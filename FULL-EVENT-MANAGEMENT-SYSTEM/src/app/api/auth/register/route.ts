import crypto from "crypto";
import { NextResponse } from "next/server";
import { hashPassword, setSessionCookie } from "@/lib/auth";
import { runInTransaction } from "@/lib/local-db";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseAdminClient, createSupabaseServerClient } from "@/lib/supabase/server";
import type { Profile } from "@/lib/types";
import { signupSchema } from "@/lib/validation";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = signupSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid registration details" },
        { status: 400 }
      );
    }

    const { full_name, email, password, role, organization } = parsed.data;
    const normalizedEmail = email.toLowerCase();

    if (isSupabaseConfigured()) {
      const supabase = await createSupabaseServerClient();
      const { data, error } = await supabase.auth.signUp({
        email: normalizedEmail,
        password,
        options: {
          data: { full_name, role },
        },
      });
      if (error || !data.user) {
        return NextResponse.json(
          { error: error?.message ?? "Unable to create account" },
          { status: 400 }
        );
      }
      const admin = process.env.SUPABASE_SERVICE_ROLE_KEY
        ? createSupabaseAdminClient()
        : supabase;

      const { data: profile, error: profErr } = await admin
        .from("profiles")
        .upsert({
          id: data.user.id,
          full_name,
          email: normalizedEmail,
          role,
          organization: organization || null,
        })
        .select("*")
        .single();

      if (profErr) {
        return NextResponse.json({ error: profErr.message }, { status: 400 });
      }
      return NextResponse.json({ user: profile }, { status: 201 });
    }

    const profile = runInTransaction((db) => {
      const settingsRow = db
        .prepare("SELECT allow_public_organiser_signup FROM platform_settings WHERE id = 'default'")
        .get() as { allow_public_organiser_signup: number } | undefined;

      if (role === "organiser" && settingsRow && settingsRow.allow_public_organiser_signup === 0) {
        throw new Error(
          "Public organiser signup is currently restricted by administrator settings"
        );
      }

      const duplicate = db
        .prepare("SELECT id FROM profiles WHERE lower(email) = lower(?)")
        .get(normalizedEmail);
      if (duplicate) {
        throw new Error("An account with this email already exists");
      }

      const id = crypto.randomUUID();
      const nowIso = new Date().toISOString();
      const passwordHash = hashPassword(password);

      db.prepare(
        `INSERT INTO profiles (id, full_name, email, password_hash, role, avatar_url, organization, bio, created_at)
         VALUES (?, ?, ?, ?, ?, NULL, ?, NULL, ?)`
      ).run(id, full_name, normalizedEmail, passwordHash, role, organization || null, nowIso);

      db.prepare(
        `INSERT INTO notifications (id, user_id, title, message, type, link_url, read_at, created_at)
         VALUES (?, ?, ?, ?, 'registration', ?, NULL, ?)`
      ).run(
        crypto.randomUUID(),
        id,
        "Welcome to EVENTORA",
        role === "organiser"
          ? "Your Organiser Mission Control is ready. Create and publish your first event."
          : "Explore upcoming events and claim your QR SmartPass.",
        role === "organiser" ? "/organiser" : "/events",
        nowIso
      );

      const created: Profile = {
        id,
        full_name,
        email: normalizedEmail,
        role,
        organization: organization || null,
        bio: null,
        avatar_url: null,
        created_at: nowIso,
      };
      return created;
    });

    await setSessionCookie(profile.id);
    return NextResponse.json({ user: profile }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Signup failed" },
      { status: 400 }
    );
  }
}
