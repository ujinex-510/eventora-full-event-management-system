import { Suspense } from "react";
import { LoginClient } from "@/components/auth-forms";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { getCurrentUser } from "@/lib/auth";
import { isDirectGoogleOAuthConfigured, isSupabaseConfigured } from "@/lib/supabase/config";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  const user = await getCurrentUser();
  const googleConfigured = isSupabaseConfigured() || isDirectGoogleOAuthConfigured();

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader user={user} />
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-12">
        <Suspense fallback={<div className="h-96 rounded-3xl bg-white/60 animate-pulse" />}>
          <LoginClient googleConfigured={googleConfigured} />
        </Suspense>
      </main>
      <SiteFooter />
    </div>
  );
}
