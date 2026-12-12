import crypto from "crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { isDirectGoogleOAuthConfigured, isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const OAUTH_STATE_COOKIE = "eventora_oauth_state";

function getBaseUrl(req: Request): string {
  if (process.env.NEXT_PUBLIC_APP_URL) {
    return process.env.NEXT_PUBLIC_APP_URL.replace(/\/$/, "");
  }
  const url = new URL(req.url);
  return `${url.protocol}//${url.host}`;
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const roleParam = searchParams.get("role") === "organiser" ? "organiser" : "participant";
  const intent = searchParams.get("intent") === "register" ? "register" : "login";
  const redirectPath = searchParams.get("redirect") || "";
  const origin = getBaseUrl(req);

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const callbackUrl = `${origin}/api/auth/callback?role=${encodeURIComponent(roleParam)}${
      redirectPath ? `&redirect=${encodeURIComponent(redirectPath)}` : ""
    }`;
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: callbackUrl,
        queryParams: { access_type: "offline", prompt: "select_account" },
      },
    });
    if (error || !data.url) {
      const target = intent === "register" ? "/register" : "/login";
      return NextResponse.redirect(
        `${origin}${target}?error=${encodeURIComponent(error?.message ?? "Unable to initiate Google sign-in")}`
      );
    }
    return NextResponse.redirect(data.url);
  }

  if (!isDirectGoogleOAuthConfigured()) {
    const target = intent === "register" ? "/register" : "/login";
    return NextResponse.redirect(
      `${origin}${target}?error=${encodeURIComponent(
        "Google OAuth requires GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in .env.local (or Supabase Google Auth enabled)."
      )}`
    );
  }

  const nonce = crypto.randomBytes(24).toString("hex");
  const statePayload = JSON.stringify({
    nonce,
    role: roleParam,
    intent,
    redirect: redirectPath.startsWith("/") ? redirectPath : "",
  });

  const cookieStore = await cookies();
  cookieStore.set(OAUTH_STATE_COOKIE, statePayload, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.VERCEL === "1" || process.env.FORCE_SECURE_COOKIES === "true",
    maxAge: 600,
  });

  const redirectUri = `${origin}/api/auth/google/callback`;
  const authUrl = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  authUrl.searchParams.set("client_id", process.env.GOOGLE_CLIENT_ID!);
  authUrl.searchParams.set("redirect_uri", redirectUri);
  authUrl.searchParams.set("response_type", "code");
  authUrl.searchParams.set("scope", "openid email profile");
  authUrl.searchParams.set("state", nonce);
  authUrl.searchParams.set("prompt", "select_account");

  return NextResponse.redirect(authUrl.toString());
}
