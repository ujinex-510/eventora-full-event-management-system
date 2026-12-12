import crypto from "crypto";
import type { DatabaseSync } from "node:sqlite";
import { computeEventHealth } from "./event-health";
import { generateOpaqueTicketCode, getLocalDb, runInTransaction } from "./local-db";
import { isSupabaseConfigured } from "./supabase/config";
import { createSupabaseAdminClient, createSupabaseServerClient } from "./supabase/server";
import type {
  AnnouncementRecord,
  AuditLogRecord,
  CheckInRecord,
  EnrichedRegistration,
  EventRecord,
  EventWithStats,
  NotificationRecord,
  PlatformSettings,
  PlatformStats,
  Profile,
  PublicationStatus,
  RegistrationRecord,
  TicketRecord,
  UserRole,
} from "./types";
import { slugify } from "./utils";
import type { z } from "zod";
import type {
  announcementSchema,
  eventSchema,
  platformSettingsSchema,
  profileUpdateSchema,
  registrationFormSchema,
} from "./validation";

export interface EventDiscoveryFilters {
  q?: string;
  category?: string;
  mode?: string;
  location?: string;
  availability?: "all" | "open" | "waitlist";
  dateWindow?: "all" | "week" | "month";
  sort?: "upcoming" | "popular";
}

function mapEventRow(row: Record<string, unknown>): EventRecord {
  return {
    ...(row as unknown as EventRecord),
    waitlist_enabled: Boolean(row.waitlist_enabled),
    approval_required: Boolean(row.approval_required),
  };
}

function mapSettingsRow(row: Record<string, unknown>): PlatformSettings {
  return {
    id: String(row.id),
    platform_name: String(row.platform_name),
    default_waitlist_enabled: Boolean(row.default_waitlist_enabled),
    max_event_capacity: Number(row.max_event_capacity),
    allow_public_organiser_signup: Boolean(row.allow_public_organiser_signup),
    maintenance_mode: Boolean(row.maintenance_mode),
    updated_at: String(row.updated_at),
  };
}

function mapAuditRow(row: Record<string, unknown>): AuditLogRecord {
  let metadata: Record<string, unknown> = {};
  if (typeof row.metadata === "string") {
    try {
      metadata = JSON.parse(row.metadata) as Record<string, unknown>;
    } catch {
      metadata = {};
    }
  } else if (row.metadata && typeof row.metadata === "object") {
    metadata = row.metadata as Record<string, unknown>;
  }
  return {
    id: String(row.id),
    actor_id: row.actor_id ? String(row.actor_id) : null,
    action: String(row.action),
    entity_type: String(row.entity_type),
    entity_id: String(row.entity_id),
    metadata,
    created_at: String(row.created_at),
  };
}

function loadLocalCollections(db: DatabaseSync) {
  const events = (db.prepare("SELECT * FROM events").all() as Record<string, unknown>[]).map(
    mapEventRow
  );
  const registrations = db
    .prepare("SELECT * FROM registrations")
    .all() as unknown as RegistrationRecord[];
  const profiles = db
    .prepare(
      "SELECT id, full_name, email, role, avatar_url, organization, bio, created_at FROM profiles"
    )
    .all() as unknown as Profile[];
  const tickets = db.prepare("SELECT * FROM tickets").all() as unknown as TicketRecord[];
  const checkIns = db.prepare("SELECT * FROM check_ins").all() as unknown as CheckInRecord[];
  const announcements = db
    .prepare("SELECT * FROM announcements ORDER BY created_at DESC")
    .all() as unknown as AnnouncementRecord[];

  return { events, registrations, profiles, tickets, checkIns, announcements };
}

function attachStats(
  events: EventRecord[],
  registrations: RegistrationRecord[],
  profiles: Profile[]
): EventWithStats[] {
  const profileMap = new Map(profiles.map((p) => [p.id, p]));
  const regByEvent = new Map<string, RegistrationRecord[]>();
  for (const r of registrations) {
    const list = regByEvent.get(r.event_id) ?? [];
    list.push(r);
    regByEvent.set(r.event_id, list);
  }

  return events.map((ev) => {
    const org = profileMap.get(ev.organiser_id);
    return {
      ...ev,
      health: computeEventHealth(ev, regByEvent.get(ev.id) ?? []),
      organiser: org
        ? {
            id: org.id,
            full_name: org.full_name,
            organization: org.organization,
            email: org.email,
          }
        : undefined,
    };
  });
}

async function fetchAllSupabaseCollections() {
  const supabase = process.env.SUPABASE_SERVICE_ROLE_KEY
    ? createSupabaseAdminClient()
    : await createSupabaseServerClient();

  const [eventsRes, regsRes, profilesRes, ticketsRes, checkInsRes, announcementsRes] =
    await Promise.all([
      supabase.from("events").select("*"),
      supabase.from("registrations").select("*"),
      supabase.from("profiles").select("*"),
      supabase.from("tickets").select("*"),
      supabase.from("check_ins").select("*"),
      supabase.from("announcements").select("*").order("created_at", { ascending: false }),
    ]);

  return {
    supabase,
    events: (eventsRes.data ?? []) as EventRecord[],
    registrations: (regsRes.data ?? []) as RegistrationRecord[],
    profiles: (profilesRes.data ?? []) as Profile[],
    tickets: (ticketsRes.data ?? []) as TicketRecord[],
    checkIns: (checkInsRes.data ?? []) as CheckInRecord[],
    announcements: (announcementsRes.data ?? []) as AnnouncementRecord[],
  };
}

export async function getPlatformStats(): Promise<PlatformStats> {
  if (isSupabaseConfigured()) {
    const { events, registrations, profiles, checkIns } = await fetchAllSupabaseCollections();
    return {
      publishedEvents: events.filter((e) => e.publication_status === "published").length,
      totalParticipants: profiles.filter((p) => p.role === "participant").length,
      activeOrganisers: profiles.filter((p) => p.role === "organiser").length,
      successfulRegistrations: registrations.filter((r) =>
        ["confirmed", "attended"].includes(r.status)
      ).length,
      totalCheckIns: checkIns.length,
      engine: "supabase",
    };
  }

  const db = getLocalDb();
  const { events, registrations, profiles, checkIns } = loadLocalCollections(db);
  return {
    publishedEvents: events.filter((e) => e.publication_status === "published").length,
    totalParticipants: profiles.filter((p) => p.role === "participant").length,
    activeOrganisers: profiles.filter((p) => p.role === "organiser").length,
    successfulRegistrations: registrations.filter((r) =>
      ["confirmed", "attended"].includes(r.status)
    ).length,
    totalCheckIns: checkIns.length,
    engine: "sqlite",
  };
}

export async function listPublishedEvents(
  filters: EventDiscoveryFilters = {}
): Promise<EventWithStats[]> {
  const data = isSupabaseConfigured()
    ? await fetchAllSupabaseCollections()
    : loadLocalCollections(getLocalDb());

  const published = attachStats(
    data.events.filter((e) => e.publication_status === "published"),
    data.registrations,
    data.profiles
  );

  const now = Date.now();
  const q = filters.q?.trim().toLowerCase() ?? "";
  const loc = filters.location?.trim().toLowerCase() ?? "";

  const filtered = published.filter((ev) => {
    if (
      q &&
      !ev.title.toLowerCase().includes(q) &&
      !ev.short_description.toLowerCase().includes(q) &&
      !ev.category.toLowerCase().includes(q)
    ) {
      return false;
    }
    if (filters.category && filters.category !== "all" && ev.category !== filters.category) {
      return false;
    }
    if (filters.mode && filters.mode !== "all" && ev.event_mode !== filters.mode) {
      return false;
    }
    if (loc && !ev.venue.toLowerCase().includes(loc)) {
      return false;
    }
    if (filters.availability === "open" && ev.health.remainingSeats <= 0) {
      return false;
    }
    if (
      filters.availability === "waitlist" &&
      !(ev.health.remainingSeats === 0 && ev.waitlist_enabled && ev.health.isRegistrationOpen)
    ) {
      return false;
    }
    if (filters.dateWindow === "week") {
      const diff = new Date(ev.start_at).getTime() - now;
      if (diff < 0 || diff > 7 * 86400000) return false;
    } else if (filters.dateWindow === "month") {
      const diff = new Date(ev.start_at).getTime() - now;
      if (diff < 0 || diff > 30 * 86400000) return false;
    }
    return true;
  });

  if (filters.sort === "popular") {
    filtered.sort((a, b) => b.health.confirmedCount - a.health.confirmedCount);
  } else {
    filtered.sort(
      (a, b) => new Date(a.start_at).getTime() - new Date(b.start_at).getTime()
    );
  }

  return filtered;
}

export async function getEventDetailBySlug(slug: string, viewer: Profile | null) {
  const data = isSupabaseConfigured()
    ? await fetchAllSupabaseCollections()
    : loadLocalCollections(getLocalDb());

  const event = data.events.find((e) => e.slug === slug);
  if (!event) return null;

  const canViewUnpublished =
    viewer && (viewer.role === "admin" || viewer.id === event.organiser_id);
  if (event.publication_status !== "published" && !canViewUnpublished) {
    return null;
  }

  const [withStats] = attachStats([event], data.registrations, data.profiles);
  const eventAnnouncements = data.announcements
    .filter((a) => a.event_id === event.id)
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

  const viewerReg = viewer
    ? data.registrations.find(
        (r) => r.event_id === event.id && r.participant_id === viewer.id
      ) ?? null
    : null;
  const viewerTicket = viewerReg
    ? data.tickets.find((t) => t.registration_id === viewerReg.id) ?? null
    : null;

  return {
    event: withStats,
    announcements: eventAnnouncements,
    viewerRegistration: viewerReg,
    viewerTicket,
  };
}

export async function getEventForEditing(eventId: string, actor: Profile): Promise<EventRecord> {
  let ev: EventRecord | undefined;
  if (isSupabaseConfigured()) {
    const { events } = await fetchAllSupabaseCollections();
    ev = events.find((e) => e.id === eventId);
  } else {
    const row = getLocalDb()
      .prepare("SELECT * FROM events WHERE id = ?")
      .get(eventId) as Record<string, unknown> | undefined;
    ev = row ? mapEventRow(row) : undefined;
  }

  if (!ev) throw new Error("Event not found");
  if (ev.organiser_id !== actor.id && actor.role !== "admin") {
    throw new Error("Forbidden: you do not own this event");
  }
  return ev;
}

export async function createEventRecord(
  input: z.infer<typeof eventSchema>,
  actor: Profile
): Promise<EventRecord> {
  if (!["organiser", "admin"].includes(actor.role)) {
    throw new Error("Only organisers or administrators can create events");
  }

  const baseSlug = slugify(input.title);
  const uniqueSuffix = crypto.randomBytes(2).toString("hex");
  const slug = `${baseSlug}-${uniqueSuffix}`;
  const nowIso = new Date().toISOString();

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from("events")
      .insert({
        organiser_id: actor.id,
        title: input.title,
        slug,
        short_description: input.short_description,
        description: input.description,
        category: input.category,
        cover_image: input.cover_image || "/covers/tech-conference.svg",
        event_mode: input.event_mode,
        venue: input.venue,
        meeting_url: input.meeting_url || null,
        start_at: new Date(input.start_at).toISOString(),
        end_at: new Date(input.end_at).toISOString(),
        registration_deadline: new Date(input.registration_deadline).toISOString(),
        capacity: input.capacity,
        waitlist_enabled: input.waitlist_enabled,
        approval_required: input.approval_required,
        publication_status: input.publication_status,
        eligibility: input.eligibility || null,
        registration_instructions: input.registration_instructions || null,
        contact_email: input.contact_email || actor.email,
        organiser_name: input.organiser_name || actor.organization || actor.full_name,
      })
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    return data as EventRecord;
  }

  return runInTransaction((db) => {
    const settingsRow = db
      .prepare("SELECT max_event_capacity FROM platform_settings WHERE id = 'default'")
      .get() as { max_event_capacity: number } | undefined;
    const maxCap = settingsRow?.max_event_capacity ?? 5000;
    if (input.capacity > maxCap) {
      throw new Error(`Capacity exceeds platform limit of ${maxCap} seats`);
    }

    const id = crypto.randomUUID();
    const startAt = new Date(input.start_at).toISOString();
    const endAt = new Date(input.end_at).toISOString();
    const deadline = new Date(input.registration_deadline).toISOString();
    const cover = input.cover_image || "/covers/tech-conference.svg";
    const contactEmail = input.contact_email || actor.email;
    const orgName = input.organiser_name || actor.organization || actor.full_name;

    db.prepare(
      `INSERT INTO events (
        id, organiser_id, title, slug, short_description, description, category, cover_image,
        event_mode, venue, meeting_url, start_at, end_at, registration_deadline, capacity,
        waitlist_enabled, approval_required, publication_status, eligibility, registration_instructions,
        contact_email, organiser_name, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      actor.id,
      input.title,
      slug,
      input.short_description,
      input.description,
      input.category,
      cover,
      input.event_mode,
      input.venue,
      input.meeting_url || null,
      startAt,
      endAt,
      deadline,
      input.capacity,
      input.waitlist_enabled ? 1 : 0,
      input.approval_required ? 1 : 0,
      input.publication_status,
      input.eligibility || null,
      input.registration_instructions || null,
      contactEmail,
      orgName,
      nowIso,
      nowIso
    );

    db.prepare(
      `INSERT INTO audit_logs (id, actor_id, action, entity_type, entity_id, metadata, created_at)
       VALUES (?, ?, ?, 'event', ?, ?, ?)`
    ).run(
      crypto.randomUUID(),
      actor.id,
      `event.${input.publication_status}`,
      id,
      JSON.stringify({ title: input.title }),
      nowIso
    );

    const row = db.prepare("SELECT * FROM events WHERE id = ?").get(id) as Record<
      string,
      unknown
    >;
    return mapEventRow(row);
  });
}

export async function updateEventRecord(
  eventId: string,
  input: z.infer<typeof eventSchema>,
  actor: Profile
): Promise<EventRecord> {
  if (isSupabaseConfigured()) {
    const existing = await getEventForEditing(eventId, actor);
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from("events")
      .update({
        title: input.title,
        short_description: input.short_description,
        description: input.description,
        category: input.category,
        cover_image: input.cover_image || existing.cover_image,
        event_mode: input.event_mode,
        venue: input.venue,
        meeting_url: input.meeting_url || null,
        start_at: new Date(input.start_at).toISOString(),
        end_at: new Date(input.end_at).toISOString(),
        registration_deadline: new Date(input.registration_deadline).toISOString(),
        capacity: input.capacity,
        waitlist_enabled: input.waitlist_enabled,
        approval_required: input.approval_required,
        publication_status: input.publication_status,
        eligibility: input.eligibility || null,
        registration_instructions: input.registration_instructions || null,
        contact_email: input.contact_email || existing.contact_email,
        organiser_name: input.organiser_name || existing.organiser_name,
      })
      .eq("id", eventId)
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    return data as EventRecord;
  }

  return runInTransaction((db) => {
    const raw = db.prepare("SELECT * FROM events WHERE id = ?").get(eventId) as
      | Record<string, unknown>
      | undefined;
    if (!raw) throw new Error("Event not found");
    const existing = mapEventRow(raw);

    if (existing.organiser_id !== actor.id && actor.role !== "admin") {
      throw new Error("Forbidden: you do not own this event");
    }

    const occ = db
      .prepare(
        "SELECT COUNT(*) AS cnt FROM registrations WHERE event_id = ? AND status IN ('confirmed', 'attended')"
      )
      .get(eventId) as { cnt: number };
    if (input.capacity < occ.cnt) {
      throw new Error(
        `Capacity cannot be lowered below currently confirmed/attended participants (${occ.cnt})`
      );
    }

    const nowIso = new Date().toISOString();
    const startAt = new Date(input.start_at).toISOString();
    const endAt = new Date(input.end_at).toISOString();
    const deadline = new Date(input.registration_deadline).toISOString();
    const nextPub =
      existing.publication_status === "suspended" && actor.role !== "admin"
        ? "suspended"
        : input.publication_status;
    const scheduleChanged =
      existing.start_at !== startAt || existing.venue !== input.venue;

    db.prepare(
      `UPDATE events SET
        title = ?, short_description = ?, description = ?, category = ?, cover_image = ?,
        event_mode = ?, venue = ?, meeting_url = ?, start_at = ?, end_at = ?, registration_deadline = ?,
        capacity = ?, waitlist_enabled = ?, approval_required = ?, publication_status = ?,
        eligibility = ?, registration_instructions = ?, contact_email = ?, organiser_name = ?, updated_at = ?
      WHERE id = ?`
    ).run(
      input.title,
      input.short_description,
      input.description,
      input.category,
      input.cover_image || existing.cover_image || null,
      input.event_mode,
      input.venue,
      input.meeting_url || null,
      startAt,
      endAt,
      deadline,
      input.capacity,
      input.waitlist_enabled ? 1 : 0,
      input.approval_required ? 1 : 0,
      nextPub,
      input.eligibility || null,
      input.registration_instructions || null,
      input.contact_email || existing.contact_email || null,
      input.organiser_name || existing.organiser_name || null,
      nowIso,
      eventId
    );

    if (scheduleChanged) {
      const affected = db
        .prepare(
          "SELECT participant_id FROM registrations WHERE event_id = ? AND status IN ('confirmed', 'waitlisted', 'pending')"
        )
        .all(eventId) as { participant_id: string }[];
      const insNotif = db.prepare(
        `INSERT INTO notifications (id, user_id, title, message, type, link_url, read_at, created_at)
         VALUES (?, ?, ?, ?, 'schedule', ?, NULL, ?)`
      );
      for (const row of affected) {
        insNotif.run(
          crypto.randomUUID(),
          row.participant_id,
          `Schedule Updated: ${input.title}`,
          `The schedule or venue for ${input.title} has been updated to ${input.venue}.`,
          `/events/${existing.slug}`,
          nowIso
        );
      }
    }

    db.prepare(
      `INSERT INTO audit_logs (id, actor_id, action, entity_type, entity_id, metadata, created_at)
       VALUES (?, ?, 'event.updated', 'event', ?, ?, ?)`
    ).run(
      crypto.randomUUID(),
      actor.id,
      eventId,
      JSON.stringify({ title: input.title }),
      nowIso
    );

    const updated = db.prepare("SELECT * FROM events WHERE id = ?").get(eventId) as Record<
      string,
      unknown
    >;
    return mapEventRow(updated);
  });
}

export async function setEventPublicationStatus(
  eventId: string,
  status: PublicationStatus,
  actor: Profile
): Promise<EventRecord> {
  if (status === "suspended" && actor.role !== "admin") {
    throw new Error("Only Super Admins can suspend events");
  }

  if (isSupabaseConfigured()) {
    await getEventForEditing(eventId, actor);
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from("events")
      .update({ publication_status: status })
      .eq("id", eventId)
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    return data as EventRecord;
  }

  return runInTransaction((db) => {
    const raw = db.prepare("SELECT * FROM events WHERE id = ?").get(eventId) as
      | Record<string, unknown>
      | undefined;
    if (!raw) throw new Error("Event not found");
    const ev = mapEventRow(raw);

    if (ev.organiser_id !== actor.id && actor.role !== "admin") {
      throw new Error("Forbidden: you do not own this event");
    }
    if (ev.publication_status === "suspended" && actor.role !== "admin") {
      throw new Error("Suspended events can only be restored by a Super Admin");
    }

    const nowIso = new Date().toISOString();
    db.prepare("UPDATE events SET publication_status = ?, updated_at = ? WHERE id = ?").run(
      status,
      nowIso,
      eventId
    );

    if (actor.role === "admin" && ev.organiser_id !== actor.id) {
      db.prepare(
        `INSERT INTO notifications (id, user_id, title, message, type, link_url, read_at, created_at)
         VALUES (?, ?, ?, ?, 'moderation', '/organiser/events', NULL, ?)`
      ).run(
        crypto.randomUUID(),
        ev.organiser_id,
        `Moderation Notice: ${ev.title}`,
        `An administrator updated your event status to "${status}".`,
        nowIso
      );
    }

    db.prepare(
      `INSERT INTO audit_logs (id, actor_id, action, entity_type, entity_id, metadata, created_at)
       VALUES (?, ?, ?, 'event', ?, ?, ?)`
    ).run(
      crypto.randomUUID(),
      actor.id,
      `event.status_${status}`,
      eventId,
      JSON.stringify({ title: ev.title }),
      nowIso
    );

    const updated = db.prepare("SELECT * FROM events WHERE id = ?").get(eventId) as Record<
      string,
      unknown
    >;
    return mapEventRow(updated);
  });
}

export async function listOrganiserEvents(organiserId: string): Promise<EventWithStats[]> {
  const data = isSupabaseConfigured()
    ? await fetchAllSupabaseCollections()
    : loadLocalCollections(getLocalDb());

  return attachStats(
    data.events.filter((e) => e.organiser_id === organiserId),
    data.registrations,
    data.profiles
  ).sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
}

export async function registerForEvent(
  input: z.infer<typeof registrationFormSchema>,
  actor: Profile
) {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.rpc("smartflow_register", {
      p_event_id: input.event_id,
      p_participant_id: actor.id,
      p_notes: input.notes || null,
      p_organization: input.organization || null,
      p_phone: input.phone || null,
    });
    if (error) throw new Error(error.message);
    return data as { registration_id: string; status: string; ticket_code: string | null };
  }

  return runInTransaction((db) => {
    const rawEv = db.prepare("SELECT * FROM events WHERE id = ?").get(input.event_id) as
      | Record<string, unknown>
      | undefined;
    if (!rawEv) throw new Error("Event not found");
    const ev = mapEventRow(rawEv);

    if (ev.publication_status !== "published") {
      throw new Error("Registration is only open for published events");
    }
    const now = new Date();
    if (now > new Date(ev.registration_deadline)) {
      throw new Error("Registration deadline has passed");
    }
    if (now > new Date(ev.end_at)) {
      throw new Error("This event has already ended");
    }

    const existing = db
      .prepare("SELECT * FROM registrations WHERE event_id = ? AND participant_id = ?")
      .get(ev.id, actor.id) as RegistrationRecord | undefined;

    if (existing && existing.status !== "cancelled" && existing.status !== "rejected") {
      throw new Error("You are already registered for this event");
    }

    const occRow = db
      .prepare(
        "SELECT COUNT(*) AS cnt FROM registrations WHERE event_id = ? AND status IN ('confirmed', 'attended')"
      )
      .get(ev.id) as { cnt: number };
    const occupied = occRow.cnt;

    let nextStatus: RegistrationRecord["status"];
    if (ev.approval_required) {
      nextStatus = "pending";
    } else if (occupied < ev.capacity) {
      nextStatus = "confirmed";
    } else if (ev.waitlist_enabled) {
      nextStatus = "waitlisted";
    } else {
      throw new Error("This event is at full capacity and waitlisting is disabled");
    }

    const nowIso = now.toISOString();
    const regId = existing ? existing.id : crypto.randomUUID();
    const orgVal = input.organization || actor.organization || null;

    if (existing) {
      db.prepare(
        `UPDATE registrations
         SET status = ?, notes = ?, organization = ?, phone = ?, registered_at = ?, updated_at = ?
         WHERE id = ?`
      ).run(nextStatus, input.notes || null, orgVal, input.phone || null, nowIso, nowIso, regId);
    } else {
      db.prepare(
        `INSERT INTO registrations (id, event_id, participant_id, status, notes, organization, phone, registered_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        regId,
        ev.id,
        actor.id,
        nextStatus,
        input.notes || null,
        orgVal,
        input.phone || null,
        nowIso,
        nowIso
      );
    }

    let ticketCode: string | null = null;
    if (nextStatus === "confirmed") {
      ticketCode = generateOpaqueTicketCode();
      db.prepare(
        `INSERT INTO tickets (id, registration_id, unique_ticket_code, status, created_at)
         VALUES (?, ?, ?, 'active', ?)
         ON CONFLICT(registration_id) DO UPDATE SET unique_ticket_code = excluded.unique_ticket_code, status = 'active'`
      ).run(crypto.randomUUID(), regId, ticketCode, nowIso);
    }

    const insNotif = db.prepare(
      `INSERT INTO notifications (id, user_id, title, message, type, link_url, read_at, created_at)
       VALUES (?, ?, ?, ?, ?, ?, NULL, ?)`
    );

    insNotif.run(
      crypto.randomUUID(),
      actor.id,
      nextStatus === "confirmed"
        ? `Confirmed: ${ev.title}`
        : nextStatus === "waitlisted"
          ? `Waitlisted: ${ev.title}`
          : `Pending Approval: ${ev.title}`,
      nextStatus === "confirmed"
        ? `Your seat is confirmed and QR SmartPass ${ticketCode} is active.`
        : nextStatus === "waitlisted"
          ? `${ev.title} is at capacity. SmartFlow placed you on the automatic FIFO waitlist.`
          : `Your registration was received and awaits organiser approval.`,
      nextStatus === "waitlisted" ? "waitlist" : "registration",
      nextStatus === "confirmed" ? "/dashboard/tickets" : "/dashboard/registrations",
      nowIso
    );

    insNotif.run(
      crypto.randomUUID(),
      ev.organiser_id,
      `New Registration: ${ev.title}`,
      `${actor.full_name} registered (${nextStatus}).`,
      "registration",
      "/organiser/registrations",
      nowIso
    );

    if (nextStatus === "confirmed" && occupied + 1 >= ev.capacity) {
      insNotif.run(
        crypto.randomUUID(),
        ev.organiser_id,
        `Capacity Reached: ${ev.title}`,
        `${ev.title} reached 100% capacity (${ev.capacity}/${ev.capacity}).`,
        "capacity",
        "/organiser/registrations",
        nowIso
      );
    }

    db.prepare(
      `INSERT INTO audit_logs (id, actor_id, action, entity_type, entity_id, metadata, created_at)
       VALUES (?, ?, ?, 'registration', ?, ?, ?)`
    ).run(
      crypto.randomUUID(),
      actor.id,
      `registration.${nextStatus}`,
      regId,
      JSON.stringify({ event_id: ev.id }),
      nowIso
    );

    return { registration_id: regId, status: nextStatus, ticket_code: ticketCode };
  });
}

export async function cancelRegistrationRecord(registrationId: string, actor: Profile) {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.rpc("smartflow_cancel_registration", {
      p_registration_id: registrationId,
      p_actor_id: actor.id,
    });
    if (error) throw new Error(error.message);
    return data as { cancelled_id: string; promoted_registration_id: string | null };
  }

  return runInTransaction((db) => {
    const reg = db
      .prepare("SELECT * FROM registrations WHERE id = ?")
      .get(registrationId) as RegistrationRecord | undefined;
    if (!reg) throw new Error("Registration not found");

    const rawEv = db.prepare("SELECT * FROM events WHERE id = ?").get(reg.event_id) as
      | Record<string, unknown>
      | undefined;
    if (!rawEv) throw new Error("Event not found");
    const ev = mapEventRow(rawEv);

    const isOwner = reg.participant_id === actor.id;
    const isOrganiserOwner = ev.organiser_id === actor.id;
    const isAdmin = actor.role === "admin";
    if (!isOwner && !isOrganiserOwner && !isAdmin) {
      throw new Error("Forbidden: you cannot cancel another participant's registration");
    }

    if (reg.status === "cancelled" || reg.status === "attended") {
      throw new Error(`Cannot cancel a registration in status "${reg.status}"`);
    }

    const wasConfirmed = reg.status === "confirmed";
    const nowIso = new Date().toISOString();

    db.prepare("UPDATE registrations SET status = 'cancelled', updated_at = ? WHERE id = ?").run(
      nowIso,
      reg.id
    );
    db.prepare("UPDATE tickets SET status = 'cancelled' WHERE registration_id = ?").run(reg.id);

    const insNotif = db.prepare(
      `INSERT INTO notifications (id, user_id, title, message, type, link_url, read_at, created_at)
       VALUES (?, ?, ?, ?, ?, ?, NULL, ?)`
    );

    insNotif.run(
      crypto.randomUUID(),
      reg.participant_id,
      `Cancelled: ${ev.title}`,
      `Your registration for ${ev.title} has been cancelled.`,
      "cancellation",
      "/dashboard/registrations",
      nowIso
    );

    insNotif.run(
      crypto.randomUUID(),
      ev.organiser_id,
      `Registration Cancelled: ${ev.title}`,
      `A seat registration for ${ev.title} was cancelled.`,
      "cancellation",
      "/organiser/registrations",
      nowIso
    );

    let promotedId: string | null = null;
    if (wasConfirmed && ev.waitlist_enabled && !ev.approval_required) {
      const nextWait = db
        .prepare(
          "SELECT * FROM registrations WHERE event_id = ? AND status = 'waitlisted' ORDER BY registered_at ASC LIMIT 1"
        )
        .get(ev.id) as RegistrationRecord | undefined;

      if (nextWait) {
        promotedId = nextWait.id;
        const promotedTicketCode = generateOpaqueTicketCode();

        db.prepare(
          "UPDATE registrations SET status = 'confirmed', updated_at = ? WHERE id = ?"
        ).run(nowIso, nextWait.id);

        db.prepare(
          `INSERT INTO tickets (id, registration_id, unique_ticket_code, status, created_at)
           VALUES (?, ?, ?, 'active', ?)
           ON CONFLICT(registration_id) DO UPDATE SET unique_ticket_code = excluded.unique_ticket_code, status = 'active'`
        ).run(crypto.randomUUID(), nextWait.id, promotedTicketCode, nowIso);

        insNotif.run(
          crypto.randomUUID(),
          nextWait.participant_id,
          `SmartFlow Promoted You: ${ev.title}!`,
          `A seat opened up! You have been promoted from the waitlist to Confirmed with QR SmartPass ${promotedTicketCode}.`,
          "waitlist",
          "/dashboard/tickets",
          nowIso
        );
      }
    }

    db.prepare(
      `INSERT INTO audit_logs (id, actor_id, action, entity_type, entity_id, metadata, created_at)
       VALUES (?, ?, 'registration.cancelled', 'registration', ?, ?, ?)`
    ).run(
      crypto.randomUUID(),
      actor.id,
      reg.id,
      JSON.stringify({ event_id: ev.id, promoted_registration_id: promotedId }),
      nowIso
    );

    return { cancelled_id: reg.id, promoted_registration_id: promotedId };
  });
}

export async function reviewRegistrationRecord(
  registrationId: string,
  decision: "approve" | "reject",
  actor: Profile
) {
  if (!["organiser", "admin"].includes(actor.role)) {
    throw new Error("Forbidden: only organisers or admins can review registrations");
  }

  if (isSupabaseConfigured()) {
    const supabase = createSupabaseAdminClient();
    const { data: reg } = await supabase
      .from("registrations")
      .select("*, events(*)")
      .eq("id", registrationId)
      .single();
    if (!reg) throw new Error("Registration not found");
    const ev = (reg as unknown as { events: EventRecord }).events;
    if (ev.organiser_id !== actor.id && actor.role !== "admin") {
      throw new Error("Forbidden: you do not own this event");
    }

    if (decision === "reject") {
      await supabase
        .from("registrations")
        .update({ status: "rejected" })
        .eq("id", registrationId);
      await supabase.from("notifications").insert({
        user_id: reg.participant_id,
        title: `Registration Update: ${ev.title}`,
        message: `Your registration for ${ev.title} was not approved.`,
        type: "approval",
        link_url: "/dashboard/registrations",
      });
      return { status: "rejected" };
    }

    const { count } = await supabase
      .from("registrations")
      .select("*", { count: "exact", head: true })
      .eq("event_id", ev.id)
      .in("status", ["confirmed", "attended"]);
    const occupied = count ?? 0;
    const nextStatus =
      occupied < ev.capacity ? "confirmed" : ev.waitlist_enabled ? "waitlisted" : null;
    if (!nextStatus) {
      throw new Error("Event has reached full capacity and cannot confirm additional seats");
    }
    await supabase
      .from("registrations")
      .update({ status: nextStatus })
      .eq("id", registrationId);
    if (nextStatus === "confirmed") {
      const code = generateOpaqueTicketCode();
      await supabase.from("tickets").upsert({
        registration_id: registrationId,
        unique_ticket_code: code,
        status: "active",
      });
    }
    return { status: nextStatus };
  }

  return runInTransaction((db) => {
    const reg = db
      .prepare("SELECT * FROM registrations WHERE id = ?")
      .get(registrationId) as RegistrationRecord | undefined;
    if (!reg) throw new Error("Registration not found");

    const rawEv = db.prepare("SELECT * FROM events WHERE id = ?").get(reg.event_id) as
      | Record<string, unknown>
      | undefined;
    if (!rawEv) throw new Error("Event not found");
    const ev = mapEventRow(rawEv);

    if (ev.organiser_id !== actor.id && actor.role !== "admin") {
      throw new Error("Forbidden: you do not own this event");
    }

    const nowIso = new Date().toISOString();
    const insNotif = db.prepare(
      `INSERT INTO notifications (id, user_id, title, message, type, link_url, read_at, created_at)
       VALUES (?, ?, ?, ?, ?, ?, NULL, ?)`
    );

    if (decision === "reject") {
      db.prepare("UPDATE registrations SET status = 'rejected', updated_at = ? WHERE id = ?").run(
        nowIso,
        reg.id
      );
      db.prepare("UPDATE tickets SET status = 'revoked' WHERE registration_id = ?").run(reg.id);

      insNotif.run(
        crypto.randomUUID(),
        reg.participant_id,
        `Registration Not Approved: ${ev.title}`,
        `The organiser could not approve your registration for ${ev.title}.`,
        "approval",
        "/dashboard/registrations",
        nowIso
      );

      db.prepare(
        `INSERT INTO audit_logs (id, actor_id, action, entity_type, entity_id, metadata, created_at)
         VALUES (?, ?, 'registration.rejected', 'registration', ?, ?, ?)`
      ).run(crypto.randomUUID(), actor.id, reg.id, JSON.stringify({ event_id: ev.id }), nowIso);

      return { status: "rejected" };
    }

    const occ = db
      .prepare(
        "SELECT COUNT(*) AS cnt FROM registrations WHERE event_id = ? AND status IN ('confirmed', 'attended')"
      )
      .get(ev.id) as { cnt: number };

    if (occ.cnt >= ev.capacity) {
      if (!ev.waitlist_enabled) {
        throw new Error("Capacity limit reached; cannot confirm more participants");
      }
      db.prepare("UPDATE registrations SET status = 'waitlisted', updated_at = ? WHERE id = ?").run(
        nowIso,
        reg.id
      );
      insNotif.run(
        crypto.randomUUID(),
        reg.participant_id,
        `Approved & Waitlisted: ${ev.title}`,
        `Your application was approved. Because capacity is full, you are placed on the priority waitlist.`,
        "waitlist",
        "/dashboard/registrations",
        nowIso
      );
      return { status: "waitlisted" };
    }

    const code = generateOpaqueTicketCode();
    db.prepare("UPDATE registrations SET status = 'confirmed', updated_at = ? WHERE id = ?").run(
      nowIso,
      reg.id
    );
    db.prepare(
      `INSERT INTO tickets (id, registration_id, unique_ticket_code, status, created_at)
       VALUES (?, ?, ?, 'active', ?)
       ON CONFLICT(registration_id) DO UPDATE SET unique_ticket_code = excluded.unique_ticket_code, status = 'active'`
    ).run(crypto.randomUUID(), reg.id, code, nowIso);

    insNotif.run(
      crypto.randomUUID(),
      reg.participant_id,
      `Registration Approved: ${ev.title}`,
      `Your seat is confirmed! QR SmartPass ${code} is now active.`,
      "approval",
      "/dashboard/tickets",
      nowIso
    );

    db.prepare(
      `INSERT INTO audit_logs (id, actor_id, action, entity_type, entity_id, metadata, created_at)
       VALUES (?, ?, 'registration.approved', 'registration', ?, ?, ?)`
    ).run(crypto.randomUUID(), actor.id, reg.id, JSON.stringify({ event_id: ev.id }), nowIso);

    return { status: "confirmed", ticket_code: code };
  });
}

export async function listParticipantRegistrations(
  participantId: string
): Promise<EnrichedRegistration[]> {
  const data = isSupabaseConfigured()
    ? await fetchAllSupabaseCollections()
    : loadLocalCollections(getLocalDb());

  const eventMap = new Map(data.events.map((e) => [e.id, e]));
  const ticketByReg = new Map(data.tickets.map((t) => [t.registration_id, t]));
  const checkInByTicket = new Map(data.checkIns.map((c) => [c.ticket_id, c]));

  return data.registrations
    .filter((r) => r.participant_id === participantId)
    .sort((a, b) => new Date(b.registered_at).getTime() - new Date(a.registered_at).getTime())
    .map((r) => {
      const ticket = ticketByReg.get(r.id) ?? null;
      return {
        ...r,
        event: eventMap.get(r.event_id),
        ticket,
        checkIn: ticket ? checkInByTicket.get(ticket.id) ?? null : null,
      };
    });
}

export async function listUserNotifications(userId: string) {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const [{ data: notifs }, { data: regs }, { data: announcements }, { data: events }] =
      await Promise.all([
        supabase
          .from("notifications")
          .select("*")
          .eq("user_id", userId)
          .order("created_at", { ascending: false }),
        supabase.from("registrations").select("event_id, status").eq("participant_id", userId),
        supabase.from("announcements").select("*").order("created_at", { ascending: false }),
        supabase.from("events").select("id, title, slug"),
      ]);
    const myEventIds = new Set(
      (regs ?? [])
        .filter((r) => !["cancelled", "rejected"].includes(r.status))
        .map((r) => r.event_id)
    );
    const eventMap = new Map((events ?? []).map((e) => [e.id, e]));
    const scopedAnnouncements = (announcements ?? [])
      .filter((a) => myEventIds.has(a.event_id))
      .map((a) => ({
        ...a,
        event_title: eventMap.get(a.event_id)?.title ?? "Event",
        event_slug: eventMap.get(a.event_id)?.slug ?? "",
      }));

    return {
      notifications: (notifs ?? []) as NotificationRecord[],
      announcements: scopedAnnouncements,
    };
  }

  const db = getLocalDb();
  const notifications = db
    .prepare("SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC")
    .all(userId) as unknown as NotificationRecord[];

  const myEventIds = new Set(
    (
      db
        .prepare(
          "SELECT event_id FROM registrations WHERE participant_id = ? AND status NOT IN ('cancelled', 'rejected')"
        )
        .all(userId) as { event_id: string }[]
    ).map((r) => r.event_id)
  );

  const events = db
    .prepare("SELECT id, title, slug FROM events")
    .all() as { id: string; title: string; slug: string }[];
  const eventMap = new Map(events.map((e) => [e.id, e]));

  const announcements = (
    db
      .prepare("SELECT * FROM announcements ORDER BY created_at DESC")
      .all() as unknown as AnnouncementRecord[]
  )
    .filter((a) => myEventIds.has(a.event_id))
    .map((a) => ({
      ...a,
      event_title: eventMap.get(a.event_id)?.title ?? "Event",
      event_slug: eventMap.get(a.event_id)?.slug ?? "",
    }));

  return { notifications, announcements };
}

export async function markNotificationsRead(userId: string, notificationId?: string) {
  const nowIso = new Date().toISOString();
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const q = supabase
      .from("notifications")
      .update({ read_at: nowIso })
      .eq("user_id", userId);
    if (notificationId) {
      await q.eq("id", notificationId);
    } else {
      await q.is("read_at", null);
    }
    return;
  }

  const db = getLocalDb();
  if (notificationId) {
    db.prepare(
      "UPDATE notifications SET read_at = ? WHERE user_id = ? AND id = ? AND read_at IS NULL"
    ).run(nowIso, userId, notificationId);
  } else {
    db.prepare(
      "UPDATE notifications SET read_at = ? WHERE user_id = ? AND read_at IS NULL"
    ).run(nowIso, userId);
  }
}

export async function updateUserProfile(
  userId: string,
  input: z.infer<typeof profileUpdateSchema>
): Promise<Profile> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from("profiles")
      .update({
        full_name: input.full_name,
        organization: input.organization || null,
        bio: input.bio || null,
        avatar_url: input.avatar_url || null,
      })
      .eq("id", userId)
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    return data as Profile;
  }

  const db = getLocalDb();
  db.prepare(
    "UPDATE profiles SET full_name = ?, organization = ?, bio = ?, avatar_url = ? WHERE id = ?"
  ).run(
    input.full_name,
    input.organization || null,
    input.bio || null,
    input.avatar_url || null,
    userId
  );

  const updated = db
    .prepare(
      "SELECT id, full_name, email, role, avatar_url, organization, bio, created_at FROM profiles WHERE id = ?"
    )
    .get(userId) as Profile | undefined;
  if (!updated) throw new Error("Profile not found");
  return updated;
}

export async function listOrganiserRegistrations(
  actor: Profile,
  eventId?: string
): Promise<EnrichedRegistration[]> {
  if (!["organiser", "admin"].includes(actor.role)) {
    throw new Error("Forbidden");
  }

  const data = isSupabaseConfigured()
    ? await fetchAllSupabaseCollections()
    : loadLocalCollections(getLocalDb());

  const allowedEvents =
    actor.role === "admin"
      ? data.events
      : data.events.filter((e) => e.organiser_id === actor.id);
  const allowedEventMap = new Map(allowedEvents.map((e) => [e.id, e]));
  const profileMap = new Map(data.profiles.map((p) => [p.id, p]));
  const ticketByReg = new Map(data.tickets.map((t) => [t.registration_id, t]));
  const checkInByTicket = new Map(data.checkIns.map((c) => [c.ticket_id, c]));

  return data.registrations
    .filter((r) => {
      if (!allowedEventMap.has(r.event_id)) return false;
      if (eventId && eventId !== "all" && r.event_id !== eventId) return false;
      return true;
    })
    .sort((a, b) => new Date(b.registered_at).getTime() - new Date(a.registered_at).getTime())
    .map((r) => {
      const p = profileMap.get(r.participant_id);
      const t = ticketByReg.get(r.id) ?? null;
      return {
        ...r,
        event: allowedEventMap.get(r.event_id),
        participant: p
          ? {
              id: p.id,
              full_name: p.full_name,
              email: p.email,
              organization: p.organization,
              avatar_url: p.avatar_url,
            }
          : undefined,
        ticket: t,
        checkIn: t ? checkInByTicket.get(t.id) ?? null : null,
      };
    });
}

export async function publishAnnouncementRecord(
  input: z.infer<typeof announcementSchema>,
  actor: Profile
) {
  if (!["organiser", "admin"].includes(actor.role)) {
    throw new Error("Forbidden");
  }

  if (isSupabaseConfigured()) {
    await getEventForEditing(input.event_id, actor);
    const supabase = await createSupabaseServerClient();
    const { data: ann, error } = await supabase
      .from("announcements")
      .insert({
        event_id: input.event_id,
        organiser_id: actor.id,
        title: input.title,
        message: input.message,
      })
      .select("*")
      .single();
    if (error) throw new Error(error.message);

    const adminClient = createSupabaseAdminClient();
    const { data: regs } = await adminClient
      .from("registrations")
      .select("participant_id")
      .eq("event_id", input.event_id)
      .in("status", ["confirmed", "waitlisted", "pending"]);
    if (regs && regs.length > 0) {
      await adminClient.from("notifications").insert(
        regs.map((r) => ({
          user_id: r.participant_id,
          title: `Announcement: ${input.title}`,
          message: input.message,
          type: "announcement",
          link_url: "/dashboard/notifications",
        }))
      );
    }
    return ann as AnnouncementRecord;
  }

  return runInTransaction((db) => {
    const rawEv = db.prepare("SELECT * FROM events WHERE id = ?").get(input.event_id) as
      | Record<string, unknown>
      | undefined;
    if (!rawEv) throw new Error("Event not found");
    const ev = mapEventRow(rawEv);
    if (ev.organiser_id !== actor.id && actor.role !== "admin") {
      throw new Error("Forbidden: you do not own this event");
    }

    const nowIso = new Date().toISOString();
    const annId = crypto.randomUUID();
    db.prepare(
      `INSERT INTO announcements (id, event_id, organiser_id, title, message, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`
    ).run(annId, ev.id, actor.id, input.title, input.message, nowIso);

    const recipients = db
      .prepare(
        "SELECT participant_id FROM registrations WHERE event_id = ? AND status IN ('confirmed', 'waitlisted', 'pending')"
      )
      .all(ev.id) as { participant_id: string }[];

    const insNotif = db.prepare(
      `INSERT INTO notifications (id, user_id, title, message, type, link_url, read_at, created_at)
       VALUES (?, ?, ?, ?, 'announcement', '/dashboard/notifications', NULL, ?)`
    );
    for (const r of recipients) {
      insNotif.run(
        crypto.randomUUID(),
        r.participant_id,
        `${ev.title}: ${input.title}`,
        input.message,
        nowIso
      );
    }

    db.prepare(
      `INSERT INTO audit_logs (id, actor_id, action, entity_type, entity_id, metadata, created_at)
       VALUES (?, ?, 'announcement.published', 'announcement', ?, ?, ?)`
    ).run(
      crypto.randomUUID(),
      actor.id,
      annId,
      JSON.stringify({ event_id: ev.id, recipients: recipients.length }),
      nowIso
    );

    return {
      id: annId,
      event_id: ev.id,
      organiser_id: actor.id,
      title: input.title,
      message: input.message,
      created_at: nowIso,
    } satisfies AnnouncementRecord;
  });
}

export async function listOrganiserAnnouncements(actor: Profile) {
  if (!["organiser", "admin"].includes(actor.role)) {
    throw new Error("Forbidden");
  }

  const data = isSupabaseConfigured()
    ? await fetchAllSupabaseCollections()
    : loadLocalCollections(getLocalDb());

  const ownedIds = new Set(
    (actor.role === "admin"
      ? data.events
      : data.events.filter((e) => e.organiser_id === actor.id)
    ).map((e) => e.id)
  );
  const eventMap = new Map(data.events.map((e) => [e.id, e]));

  return data.announcements
    .filter((a) => ownedIds.has(a.event_id))
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .map((a) => ({ ...a, event_title: eventMap.get(a.event_id)?.title ?? "Event" }));
}

export async function verifyAndCheckInTicket(ticketCode: string, actor: Profile) {
  if (!["organiser", "admin"].includes(actor.role)) {
    throw new Error("Only authorised organisers can check in participants");
  }
  const cleanCode = ticketCode.trim().toUpperCase();

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.rpc("smartflow_verify_checkin", {
      p_ticket_code: cleanCode,
      p_organiser_id: actor.id,
    });
    if (error) throw new Error(error.message);
    return data as { ticket_id: string; registration_id: string; event_title: string };
  }

  return runInTransaction((db) => {
    const ticket = db
      .prepare("SELECT * FROM tickets WHERE upper(unique_ticket_code) = ?")
      .get(cleanCode) as TicketRecord | undefined;
    if (!ticket) {
      throw new Error("Invalid QR SmartPass: ticket code does not exist");
    }

    const reg = db
      .prepare("SELECT * FROM registrations WHERE id = ?")
      .get(ticket.registration_id) as RegistrationRecord | undefined;
    if (!reg) throw new Error("Associated registration record not found");

    const rawEv = db.prepare("SELECT * FROM events WHERE id = ?").get(reg.event_id) as
      | Record<string, unknown>
      | undefined;
    if (!rawEv) throw new Error("Associated event not found");
    const ev = mapEventRow(rawEv);

    if (ev.organiser_id !== actor.id && actor.role !== "admin") {
      throw new Error("Unauthorised check-in: you do not own this event");
    }

    if (ticket.status === "used" || reg.status === "attended") {
      throw new Error("Duplicate check-in blocked: this SmartPass has already been used");
    }

    if (ticket.status === "cancelled" || reg.status === "cancelled") {
      throw new Error("Cancelled ticket: this registration was cancelled and cannot enter");
    }

    if (ticket.status !== "active" || reg.status !== "confirmed") {
      throw new Error(`Invalid pass state (${ticket.status} / ${reg.status})`);
    }

    const nowIso = new Date().toISOString();
    db.prepare("UPDATE tickets SET status = 'used' WHERE id = ?").run(ticket.id);
    db.prepare("UPDATE registrations SET status = 'attended', updated_at = ? WHERE id = ?").run(
      nowIso,
      reg.id
    );
    db.prepare(
      "INSERT INTO check_ins (id, ticket_id, checked_in_by, checked_in_at) VALUES (?, ?, ?, ?)"
    ).run(crypto.randomUUID(), ticket.id, actor.id, nowIso);

    const participant = db
      .prepare("SELECT full_name, email FROM profiles WHERE id = ?")
      .get(reg.participant_id) as { full_name: string; email: string } | undefined;

    db.prepare(
      `INSERT INTO notifications (id, user_id, title, message, type, link_url, read_at, created_at)
       VALUES (?, ?, ?, ?, 'checkin', '/dashboard/tickets', NULL, ?)`
    ).run(
      crypto.randomUUID(),
      reg.participant_id,
      `Checked In: ${ev.title}`,
      `Your QR SmartPass ${ticket.unique_ticket_code} was verified at check-in.`,
      nowIso
    );

    db.prepare(
      `INSERT INTO audit_logs (id, actor_id, action, entity_type, entity_id, metadata, created_at)
       VALUES (?, ?, 'ticket.checked_in', 'ticket', ?, ?, ?)`
    ).run(
      crypto.randomUUID(),
      actor.id,
      ticket.id,
      JSON.stringify({
        event_id: ev.id,
        participant_name: participant?.full_name ?? "Participant",
        code: ticket.unique_ticket_code,
      }),
      nowIso
    );

    return {
      ticket_id: ticket.id,
      registration_id: reg.id,
      event_title: ev.title,
      participant_name: participant?.full_name ?? "Participant",
      participant_email: participant?.email ?? "",
      ticket_code: ticket.unique_ticket_code,
      checked_in_at: nowIso,
    };
  });
}

export async function getAdminOverview(actor: Profile) {
  if (actor.role !== "admin") {
    throw new Error("Forbidden: Super Admin access required");
  }

  if (isSupabaseConfigured()) {
    const admin = createSupabaseAdminClient();
    const [collections, logsRes, settingsRes] = await Promise.all([
      fetchAllSupabaseCollections(),
      admin.from("audit_logs").select("*").order("created_at", { ascending: false }).limit(80),
      admin.from("platform_settings").select("*").eq("id", "default").single(),
    ]);
    return {
      events: attachStats(collections.events, collections.registrations, collections.profiles),
      profiles: collections.profiles,
      registrations: collections.registrations,
      checkIns: collections.checkIns,
      auditLogs: (logsRes.data ?? []) as AuditLogRecord[],
      settings: settingsRes.data as PlatformSettings,
    };
  }

  const db = getLocalDb();
  const collections = loadLocalCollections(db);
  const rawLogs = db
    .prepare("SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT 80")
    .all() as Record<string, unknown>[];
  const rawSettings = db
    .prepare("SELECT * FROM platform_settings WHERE id = 'default'")
    .get() as Record<string, unknown>;

  return {
    events: attachStats(collections.events, collections.registrations, collections.profiles),
    profiles: collections.profiles,
    registrations: collections.registrations,
    checkIns: collections.checkIns,
    auditLogs: rawLogs.map(mapAuditRow),
    settings: mapSettingsRow(rawSettings),
  };
}

export async function updateUserRoleByAdmin(
  targetUserId: string,
  nextRole: UserRole,
  actor: Profile
) {
  if (actor.role !== "admin") {
    throw new Error("Forbidden: Super Admin access required");
  }
  if (targetUserId === actor.id && nextRole !== "admin") {
    throw new Error("You cannot demote your own active Super Admin session");
  }

  if (isSupabaseConfigured()) {
    const admin = createSupabaseAdminClient();
    const { data, error } = await admin
      .from("profiles")
      .update({ role: nextRole })
      .eq("id", targetUserId)
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    return data as Profile;
  }

  return runInTransaction((db) => {
    const target = db
      .prepare(
        "SELECT id, full_name, email, role, avatar_url, organization, bio, created_at FROM profiles WHERE id = ?"
      )
      .get(targetUserId) as Profile | undefined;
    if (!target) throw new Error("User profile not found");

    const prevRole = target.role;
    const nowIso = new Date().toISOString();

    db.prepare("UPDATE profiles SET role = ? WHERE id = ?").run(nextRole, targetUserId);
    target.role = nextRole;

    db.prepare(
      `INSERT INTO notifications (id, user_id, title, message, type, link_url, read_at, created_at)
       VALUES (?, ?, 'Account Role Updated', ?, 'moderation', '/dashboard/profile', NULL, ?)`
    ).run(
      crypto.randomUUID(),
      target.id,
      `An administrator updated your EVENTORA role from ${prevRole} to ${nextRole}.`,
      nowIso
    );

    db.prepare(
      `INSERT INTO audit_logs (id, actor_id, action, entity_type, entity_id, metadata, created_at)
       VALUES (?, ?, 'user.role_updated', 'profile', ?, ?, ?)`
    ).run(
      crypto.randomUUID(),
      actor.id,
      target.id,
      JSON.stringify({ from: prevRole, to: nextRole, email: target.email }),
      nowIso
    );

    return target;
  });
}

export async function updatePlatformSettingsByAdmin(
  input: z.infer<typeof platformSettingsSchema>,
  actor: Profile
): Promise<PlatformSettings> {
  if (actor.role !== "admin") {
    throw new Error("Forbidden: Super Admin access required");
  }

  const nowIso = new Date().toISOString();
  if (isSupabaseConfigured()) {
    const admin = createSupabaseAdminClient();
    const { data, error } = await admin
      .from("platform_settings")
      .update({ ...input, updated_at: nowIso })
      .eq("id", "default")
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    return data as PlatformSettings;
  }

  return runInTransaction((db) => {
    db.prepare(
      `UPDATE platform_settings SET
        platform_name = ?,
        default_waitlist_enabled = ?,
        max_event_capacity = ?,
        allow_public_organiser_signup = ?,
        maintenance_mode = ?,
        updated_at = ?
       WHERE id = 'default'`
    ).run(
      input.platform_name,
      input.default_waitlist_enabled ? 1 : 0,
      input.max_event_capacity,
      input.allow_public_organiser_signup ? 1 : 0,
      input.maintenance_mode ? 1 : 0,
      nowIso
    );

    db.prepare(
      `INSERT INTO audit_logs (id, actor_id, action, entity_type, entity_id, metadata, created_at)
       VALUES (?, ?, 'settings.updated', 'platform_settings', 'default', ?, ?)`
    ).run(crypto.randomUUID(), actor.id, JSON.stringify(input), nowIso);

    return {
      id: "default",
      ...input,
      updated_at: nowIso,
    };
  });
}
