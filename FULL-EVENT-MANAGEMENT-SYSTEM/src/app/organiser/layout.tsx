import Link from "next/link";
import { redirect } from "next/navigation";
import { ShieldAlert } from "lucide-react";
import { OrganiserShell } from "@/components/organiser-shell";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function OrganiserLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login?redirect=/organiser");
  }

  if (!["organiser", "admin"].includes(user.role)) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <div className="max-w-md w-full hairline-card rounded-3xl p-8 bg-white text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-extrabold text-[#1D356D]">
            403 · Organiser Access Required
          </h1>
          <p className="text-sm text-[#585C75]">
            Your account role is <strong>{user.role}</strong>. Participants cannot access
            organiser management tools or participant rosters.
          </p>
          <div className="flex justify-center gap-3 pt-2">
            <Link
              href="/dashboard"
              className="px-4 py-2.5 rounded-xl bg-[#1D356D] text-white text-xs font-bold"
            >
              Return to Participant Dashboard
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return <OrganiserShell user={user}>{children}</OrganiserShell>;
}
