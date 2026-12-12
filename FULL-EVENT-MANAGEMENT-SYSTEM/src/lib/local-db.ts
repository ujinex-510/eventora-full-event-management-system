import crypto from "crypto";
import fs from "fs";
import os from "os";
import path from "path";
import { DatabaseSync } from "node:sqlite";
import { createInitialSeedData, DEFAULT_SEED_PASSWORD } from "./seed-data";

const globalForDb = globalThis as typeof globalThis & {
  __eventoraSqliteDb?: DatabaseSync;
};

function resolveDbPath(): string {
  if (process.env.EVENTORA_DB_PATH) {
    return process.env.EVENTORA_DB_PATH;
  }
  const projectDataDir = path.join(process.cwd(), "data");
  try {
    fs.mkdirSync(projectDataDir, { recursive: true });
    fs.accessSync(projectDataDir, fs.constants.W_OK);
    return path.join(projectDataDir, "eventora.db");
  } catch {
    return path.join(os.tmpdir(), "eventora.db");
  }
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, original] = storedHash.split(":");
  if (!salt || !original) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const originalBuf = Buffer.from(original, "hex");
  if (derived.length !== originalBuf.length) return false;
  return crypto.timingSafeEqual(derived, originalBuf);
}

export function generateOpaqueTicketCode(): string {
  const hex = crypto.randomBytes(8).toString("hex").toUpperCase();
  return `EVT-${hex.slice(0, 4)}-${hex.slice(4, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}`;
}

function initializeSchema(db: DatabaseSync): void {
  db.exec(`
    PRAGMA foreign_keys = ON;
    PRAGMA journal_mode = WAL;

    CREATE TABLE IF NOT EXISTS profiles (
      id TEXT PRIMARY KEY,
      full_name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'participant' CHECK (role IN ('participant', 'organiser', 'admin')),
      avatar_url TEXT,
      organization TEXT,
      bio TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS events (
      id TEXT PRIMARY KEY,
      organiser_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      slug TEXT NOT NULL UNIQUE,
      short_description TEXT NOT NULL,
      description TEXT NOT NULL,
      category TEXT NOT NULL,
      cover_image TEXT,
      event_mode TEXT NOT NULL CHECK (event_mode IN ('online', 'offline', 'hybrid')),
      venue TEXT NOT NULL,
      meeting_url TEXT,
      start_at TEXT NOT NULL,
      end_at TEXT NOT NULL,
      registration_deadline TEXT NOT NULL,
      capacity INTEGER NOT NULL CHECK (capacity > 0 AND capacity <= 50000),
      waitlist_enabled INTEGER NOT NULL DEFAULT 1,
      approval_required INTEGER NOT NULL DEFAULT 0,
      publication_status TEXT NOT NULL DEFAULT 'draft' CHECK (publication_status IN ('draft', 'published', 'unpublished', 'suspended')),
      eligibility TEXT,
      registration_instructions TEXT,
      contact_email TEXT,
      organiser_name TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS registrations (
      id TEXT PRIMARY KEY,
      event_id TEXT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
      participant_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      status TEXT NOT NULL CHECK (status IN ('pending', 'confirmed', 'waitlisted', 'rejected', 'cancelled', 'attended')),
      notes TEXT,
      organization TEXT,
      phone TEXT,
      registered_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      UNIQUE (event_id, participant_id)
    );

    CREATE TABLE IF NOT EXISTS tickets (
      id TEXT PRIMARY KEY,
      registration_id TEXT NOT NULL UNIQUE REFERENCES registrations(id) ON DELETE CASCADE,
      unique_ticket_code TEXT NOT NULL UNIQUE,
      status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'used', 'cancelled', 'revoked')),
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS announcements (
      id TEXT PRIMARY KEY,
      event_id TEXT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
      organiser_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      type TEXT NOT NULL CHECK (type IN ('registration', 'waitlist', 'approval', 'cancellation', 'announcement', 'schedule', 'capacity', 'checkin', 'moderation')),
      link_url TEXT,
      read_at TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS check_ins (
      id TEXT PRIMARY KEY,
      ticket_id TEXT NOT NULL UNIQUE REFERENCES tickets(id) ON DELETE CASCADE,
      checked_in_by TEXT NOT NULL REFERENCES profiles(id),
      checked_in_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id TEXT PRIMARY KEY,
      actor_id TEXT REFERENCES profiles(id) ON DELETE SET NULL,
      action TEXT NOT NULL,
      entity_type TEXT NOT NULL,
      entity_id TEXT NOT NULL,
      metadata TEXT NOT NULL DEFAULT '{}',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS platform_settings (
      id TEXT PRIMARY KEY,
      platform_name TEXT NOT NULL DEFAULT 'EVENTORA',
      default_waitlist_enabled INTEGER NOT NULL DEFAULT 1,
      max_event_capacity INTEGER NOT NULL DEFAULT 5000,
      allow_public_organiser_signup INTEGER NOT NULL DEFAULT 1,
      maintenance_mode INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_events_status_start ON events(publication_status, start_at);
    CREATE INDEX IF NOT EXISTS idx_events_organiser ON events(organiser_id);
    CREATE INDEX IF NOT EXISTS idx_reg_event_status ON registrations(event_id, status, registered_at);
    CREATE INDEX IF NOT EXISTS idx_reg_participant ON registrations(participant_id, registered_at);
    CREATE INDEX IF NOT EXISTS idx_notif_user ON notifications(user_id, created_at);
  `);
}

function seedIfEmpty(db: DatabaseSync): void {
  const row = db.prepare("SELECT COUNT(*) AS cnt FROM profiles").get() as { cnt: number };
  if (row.cnt > 0) return;

  const seed = createInitialSeedData(hashPassword(DEFAULT_SEED_PASSWORD));

  db.exec("BEGIN IMMEDIATE");
  try {
    const insertProfile = db.prepare(`
      INSERT INTO profiles (id, full_name, email, password_hash, role, avatar_url, organization, bio, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const p of seed.profiles) {
      insertProfile.run(
        p.id,
        p.full_name,
        p.email,
        seed.passwords[p.id],
        p.role,
        p.avatar_url ?? null,
        p.organization ?? null,
        p.bio ?? null,
        p.created_at
      );
    }

    const insertEvent = db.prepare(`
      INSERT INTO events (
        id, organiser_id, title, slug, short_description, description, category, cover_image,
        event_mode, venue, meeting_url, start_at, end_at, registration_deadline, capacity,
        waitlist_enabled, approval_required, publication_status, eligibility, registration_instructions,
        contact_email, organiser_name, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const ev of seed.events) {
      insertEvent.run(
        ev.id,
        ev.organiser_id,
        ev.title,
        ev.slug,
        ev.short_description,
        ev.description,
        ev.category,
        ev.cover_image ?? null,
        ev.event_mode,
        ev.venue,
        ev.meeting_url ?? null,
        ev.start_at,
        ev.end_at,
        ev.registration_deadline,
        ev.capacity,
        ev.waitlist_enabled ? 1 : 0,
        ev.approval_required ? 1 : 0,
        ev.publication_status,
        ev.eligibility ?? null,
        ev.registration_instructions ?? null,
        ev.contact_email ?? null,
        ev.organiser_name ?? null,
        ev.created_at,
        ev.updated_at
      );
    }

    const insertReg = db.prepare(`
      INSERT INTO registrations (id, event_id, participant_id, status, notes, organization, phone, registered_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const r of seed.registrations) {
      insertReg.run(
        r.id,
        r.event_id,
        r.participant_id,
        r.status,
        r.notes ?? null,
        r.organization ?? null,
        r.phone ?? null,
        r.registered_at,
        r.updated_at
      );
    }

    const insertTicket = db.prepare(`
      INSERT INTO tickets (id, registration_id, unique_ticket_code, status, created_at)
      VALUES (?, ?, ?, ?, ?)
    `);
    for (const t of seed.tickets) {
      insertTicket.run(t.id, t.registration_id, t.unique_ticket_code, t.status, t.created_at);
    }

    const insertCheckIn = db.prepare(`
      INSERT INTO check_ins (id, ticket_id, checked_in_by, checked_in_at)
      VALUES (?, ?, ?, ?)
    `);
    for (const c of seed.check_ins) {
      insertCheckIn.run(c.id, c.ticket_id, c.checked_in_by, c.checked_in_at);
    }

    const insertAnn = db.prepare(`
      INSERT INTO announcements (id, event_id, organiser_id, title, message, created_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    for (const a of seed.announcements) {
      insertAnn.run(a.id, a.event_id, a.organiser_id, a.title, a.message, a.created_at);
    }

    const insertNotif = db.prepare(`
      INSERT INTO notifications (id, user_id, title, message, type, link_url, read_at, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const n of seed.notifications) {
      insertNotif.run(
        n.id,
        n.user_id,
        n.title,
        n.message,
        n.type,
        n.link_url ?? null,
        n.read_at ?? null,
        n.created_at
      );
    }

    const insertAudit = db.prepare(`
      INSERT INTO audit_logs (id, actor_id, action, entity_type, entity_id, metadata, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    for (const log of seed.audit_logs) {
      insertAudit.run(
        log.id,
        log.actor_id ?? null,
        log.action,
        log.entity_type,
        log.entity_id,
        JSON.stringify(log.metadata ?? {}),
        log.created_at
      );
    }

    db.prepare(`
      INSERT INTO platform_settings (
        id, platform_name, default_waitlist_enabled, max_event_capacity,
        allow_public_organiser_signup, maintenance_mode, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
      seed.settings.id,
      seed.settings.platform_name,
      seed.settings.default_waitlist_enabled ? 1 : 0,
      seed.settings.max_event_capacity,
      seed.settings.allow_public_organiser_signup ? 1 : 0,
      seed.settings.maintenance_mode ? 1 : 0,
      seed.settings.updated_at
    );

    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}

export function getLocalDb(): DatabaseSync {
  if (globalForDb.__eventoraSqliteDb) {
    return globalForDb.__eventoraSqliteDb;
  }
  const dbPath = resolveDbPath();
  const db = new DatabaseSync(dbPath);
  initializeSchema(db);
  seedIfEmpty(db);
  globalForDb.__eventoraSqliteDb = db;
  return db;
}

export function runInTransaction<T>(fn: (db: DatabaseSync) => T): T {
  const db = getLocalDb();
  db.exec("BEGIN IMMEDIATE");
  try {
    const result = fn(db);
    db.exec("COMMIT");
    return result;
  } catch (err) {
    try {
      db.exec("ROLLBACK");
    } catch {
      // Ignore rollback errors if transaction wasn't open
    }
    throw err;
  }
}
