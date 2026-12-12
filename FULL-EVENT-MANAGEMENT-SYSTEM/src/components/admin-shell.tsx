"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  LayoutDashboard,
  LogOut,
  Shield,
  ShieldAlert,
  Users,
} from "lucide-react";
import type { Profile } from "@/lib/types";
import { cn } from "@/lib/utils";
import { BrandLogo } from "./brand-logo";

export function AdminShell({
  user,
  children,
}: {
  user: Profile;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();

  const nav = [
    { href: "/admin", label: "Governance Overview", icon: LayoutDashboard, exact: true },
    { href: "/admin/users", label: "User & Role Matrix", icon: Users },
    { href: "/admin/events", label: "Event Moderation", icon: ShieldAlert },
    { href: "/admin/analytics", label: "Analytics & Settings", icon: BarChart3 },
  ];

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F6FB]">
      {/* Executive Governance Command Header (distinct from Participant & Organiser) */}
      <header className="bg-[#101B3B] text-white border-b border-[#86396E]/40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <BrandLogo inverted size="sm" />
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#86396E]/35 border border-[#C23E73]/40 text-xs font-bold text-[#F4A8C7]">
              <Shield className="w-3.5 h-3.5" />
              Super Admin Governance
            </span>
          </div>

          <div className="flex items-center gap-2.5 text-xs">
            <Link
              href="/organiser"
              className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 font-semibold"
            >
              Organiser Hub
            </Link>
            <Link
              href="/events"
              className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 font-semibold"
            >
              Public Site
            </Link>
            <span className="hidden sm:inline text-white/75 px-2">{user.full_name}</span>
            <button
              type="button"
              onClick={handleLogout}
              className="p-2 rounded-lg bg-white/10 hover:bg-[#C23E73] transition-colors"
              title="Sign out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="bg-[#1D356D]/75 border-t border-white/10">
          <nav
            className="max-w-7xl mx-auto px-4 sm:px-6 flex items-center gap-2 overflow-x-auto py-2"
            aria-label="Admin navigation"
          >
            {nav.map((item) => {
              const Icon = item.icon;
              const active = item.exact
                ? pathname === item.href
                : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold whitespace-nowrap transition-colors",
                    active
                      ? "bg-[#C23E73] text-white"
                      : "text-white/75 hover:text-white hover:bg-white/10"
                  )}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-8">
        {children}
      </main>
    </div>
  );
}
