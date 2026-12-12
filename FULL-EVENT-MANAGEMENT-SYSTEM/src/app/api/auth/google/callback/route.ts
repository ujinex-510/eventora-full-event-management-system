import crypto from "crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { hashPassword, setSessionCookie } from "@/lib/auth";
import { runInTransaction } from "@/lib/local-db";
import { isDirectGoogleOAuthConfigured } from "@/lib/supabase/config";
import type { Profile } from "@/lib/types";

const OAUTH_STATE_COOKIE = "eventora_oauth_state";

function getBaseUrl(req: Request): string {
  if (process.env.NEXT_PUBLIC_APP_URL) {
    return process.env.NEXT_PUBLIC_APP_URL.replace(/\/$/, "");
  }
  const url = new URL(req.url);
  return `${url.protocol}//${url.host}`;
}

export async function GET(req: Request) {
  const origin = getBaseUrl(req);
  const { searchParams } = new URL(req.url);
  const code = searchParams.get("code");
  const state = searchParams.get("state");
  const oauthError = searchParams.get("error");

  if (oauthError) {
    return NextResponse.redirect(
      `${origin}/login?error=${encodeURIComponent(`Google sign-in cancelled: ${oauthError}`)}`
    );
  }

  if (!isDirectGoogleOAuthConfigured()) {
    return NextResponse.redirect(
      `${origin}/login?error=${encodeURIComponent("Google OAuth is not configured.")}`
    );
  }

  const cookieStore = await cookies();
  const rawState = cookieStore.get(OAUTH_STATE_COOKIE)?.value;
  cookieStore.delete(OAUTH_STATE_COOKIE);

  if (!rawState || !code || !state) {
    return NextResponse.redirect(
      `${origin}/login?error=${encodeURIComponent("Invalid or expired Google OAuth state.")}`
    );
  }

  let parsedState: {
    nonce: string;
    role: "participant" | "organiser";
    intent: "login" | "register";
    redirect: string;
  };
  try {
    parsedState = JSON.parse(rawState);
  } catch {
    return NextResponse.redirect(
      `${origin}/login?error=${encodeURIComponent("Corrupted OAuth state.")}`
    );
  }

  const a = Buffer.from(parsedState.nonce);
  const b = Buffer.from(state);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return NextResponse.redirect(
      `${origin}/login?error=${encodeURIComponent("OAuth state verification failed.")}`
    );
  }

  try {
    const redirectUri = `${origin}/api/auth/google/callback`;
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: process.env.GOOGLE_CLIENT_ID!,
        client_secret: process.env.GOOGLE_CLIENT_SECRET!,
        redirect_uri: redirectUri,
        grant_type: "authorization_code",
      }),
    });
    const tokenJson = (await tokenRes.json()) as {
      access_token?: string;
      error_description?: string;
    };
    if (!tokenRes.ok || !tokenJson.access_token) {
      throw new Error(tokenJson.error_description ?? "Failed to exchange Google code");
    }

    const userInfoRes = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
      headers: { Authorization: `Bearer ${tokenJson.access_token}` },
    });
    const userInfo = (await userInfoRes.json()) as {
      email?: string;
      email_verified?: boolean;
      name?: string;
      picture?: string;
    };

    if (!userInfo.email || !userInfo.email_verified) {
      throw new Error("Google account email is missing or not verified.");
    }

    const normalizedEmail = userInfo.email.toLowerCase();
    const displayName = userInfo.name?.trim() || normalizedEmail.split("@")[0];
    const requestedRole = parsedState.role === "organiser" ? "organiser" : "participant";

    const profile = runInTransaction((db) => {
      const existing = db
        .prepare(
          "SELECT id, full_name, email, role, avatar_url, organization, bio, created_at FROM profiles WHERE lower(email) = lower(?)"
        )
        .get(normalizedEmail) as Profile | undefined;

      const nowIso = new Date().toISOString();

      if (existing) {
        if (userInfo.picture && !existing.avatar_url) {
          db.prepare("UPDATE profiles SET avatar_url = ? WHERE id = ?").run(
            userInfo.picture,
            existing.id
          );
          existing.avatar_url = userInfo.picture;
        }
        db.prepare(
          `INSERT INTO audit_logs (id, actor_id, action, entity_type, entity_id, metadata, created_at)
           VALUES (?, ?, 'user.google_login', 'profile', ?, ?, ?)`
        ).run(
          crypto.randomUUID(),
          existing.id,
          existing.id,
          JSON.stringify({ email: existing.email }),
          nowIso
        );
        return existing;
      }

      const settingsRow = db
        .prepare("SELECT allow_public_organiser_signup FROM platform_settings WHERE id = 'default'")
        .get() as { allow_public_organiser_signup: number } | undefined;

      const finalRole =
        requestedRole === "organiser" &&
        (!settingsRow || settingsRow.allow_public_organiser_signup === 1)
          ? "organiser"
          : "participant";

      const newId = crypto.randomUUID();
      const randomSecret = hashPassword(crypto.randomBytes(32).toString("hex"));

      db.prepare(
        `INSERT INTO profiles (id, full_name, email, password_hash, role, avatar_url, organization, bio, created_at)
         VALUES (?, ?, ?, ?, ?, ?, NULL, NULL, ?)`
      ).run(
        newId,
        displayName,
        normalizedEmail,
        randomSecret,
        finalRole,
        userInfo.picture ?? null,
        nowIso
      );

      db.prepare(
        `INSERT INTO notifications (id, user_id, title, message, type, link_url, read_at, created_at)
         VALUES (?, ?, 'Welcome to EVENTORA', ?, 'registration', ?, NULL, ?)`
      ).run(
        crypto.randomUUID(),
        newId,
        finalRole === "organiser"
          ? "Your Organiser Studio is ready via Google Sign-Up."
          : "Your Participant Pass Dock is ready via Google Sign-Up.",
        finalRole === "organiser" ? "/organiser" : "/events",
        nowIso
      );

      db.prepare(
        `INSERT INTO audit_logs (id, actor_id, action, entity_type, entity_id, metadata, created_at)
         VALUES (?, ?, 'user.google_signup', 'profile', ?, ?, ?)`
      ).run(
        crypto.randomUUID(),
        newId,
        newId,
        JSON.stringify({ email: normalizedEmail, role: finalRole }),
        nowIso
      );

      return {
        id: newId,
        full_name: displayName,
        email: normalizedEmail,
        role: finalRole,
        avatar_url: userInfo.picture ?? null,
        organization: null,
        bio: null,
        created_at: nowIso,
      } satisfies Profile;
    });

    await setSessionCookie(profile.id);

    const dest =
      parsedState.redirect ||
      (profile.role === "admin"
        ? "/admin"
        : profile.role === "organiser"
          ? "/organiser"
          : "/dashboard");
    return NextResponse.redirect(`${origin}${dest}`);
  } catch (err) {
    const target = parsedState.intent === "register" ? "/register" : "/login";
    return NextResponse.redirect(
      `${origin}${target}?error=${encodeURIComponent(
        err instanceof Error ? err.message : "Google authentication failed"
      )}`
    );
  }
}
