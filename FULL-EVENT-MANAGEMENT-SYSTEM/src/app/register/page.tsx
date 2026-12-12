import { Suspense } from "react";
import { RegisterClient } from "@/components/auth-forms";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { getCurrentUser } from "@/lib/auth";
import { isDirectGoogleOAuthConfigured, isSupabaseConfigured } from "@/lib/supabase/config";

export const dynamic = "force-dynamic";

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ role?: string }>;
}) {
  const params = await searchParams;
  const defaultRole = params.role === "organiser" ? "organiser" : "participant";
  const user = await getCurrentUser();
  const googleConfigured = isSupabaseConfigured() || isDirectGoogleOAuthConfigured();

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader user={user} />
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-12">
        <Suspense fallback={<div className="h-96 rounded-3xl bg-white/60 animate-pulse" />}>
          <RegisterClient
            defaultRole={defaultRole}
            googleConfigured={googleConfigured}
          />
        </Suspense>
      </main>
      <SiteFooter />
    </div>
  );
}
