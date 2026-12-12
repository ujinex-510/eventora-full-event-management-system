import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseAdminClient, createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const code = url.searchParams.get("code");
  const roleParam = url.searchParams.get("role") === "organiser" ? "organiser" : "participant";
  const redirectParam = url.searchParams.get("redirect") || "";
  const origin = `${url.protocol}//${url.host}`;

  if (!isSupabaseConfigured() || !code) {
    return NextResponse.redirect(`${origin}/login?error=Invalid+OAuth+callback`);
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.exchangeCodeForSession(code);
  if (error || !data.user) {
    return NextResponse.redirect(
      `${origin}/login?error=${encodeURIComponent(error?.message ?? "OAuth exchange failed")}`
    );
  }

  const admin = process.env.SUPABASE_SERVICE_ROLE_KEY
    ? createSupabaseAdminClient()
    : supabase;

  const { data: existingProfile } = await admin
    .from("profiles")
    .select("*")
    .eq("id", data.user.id)
    .single();

  let finalRole = existingProfile?.role as string | undefined;

  if (!existingProfile) {
    finalRole = roleParam;
    const fullName =
      (data.user.user_metadata?.full_name as string | undefined) ||
      (data.user.user_metadata?.name as string | undefined) ||
      data.user.email?.split("@")[0] ||
      "EVENTORA User";

    await admin.from("profiles").insert({
      id: data.user.id,
      full_name: fullName,
      email: data.user.email!,
      role: finalRole,
      avatar_url: (data.user.user_metadata?.avatar_url as string | undefined) ?? null,
    });
  }

  const dest =
    redirectParam.startsWith("/")
      ? redirectParam
      : finalRole === "admin"
        ? "/admin"
        : finalRole === "organiser"
          ? "/organiser"
          : "/dashboard";

  return NextResponse.redirect(`${origin}${dest}`);
}
