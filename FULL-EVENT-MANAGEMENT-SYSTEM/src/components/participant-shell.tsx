"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  CalendarCheck,
  Compass,
  History,
  LayoutGrid,
  LogOut,
  Ticket,
  User,
} from "lucide-react";
import type { Profile } from "@/lib/types";
import { cn } from "@/lib/utils";
import { BrandLogo } from "./brand-logo";

export function ParticipantShell({
  user,
  unreadCount,
  children,
}: {
  user: Profile;
  unreadCount: number;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();

  const tabs = [
    { href: "/dashboard", label: "Overview", icon: LayoutGrid },
    { href: "/dashboard/registrations", label: "My Registrations", icon: CalendarCheck },
    { href: "/dashboard/tickets", label: "My Tickets", icon: Ticket },
    {
      href: "/dashboard/notifications",
      label: "Notifications",
      icon: Bell,
      badge: unreadCount,
    },
    { href: "/dashboard/history", label: "History", icon: History },
    { href: "/dashboard/profile", label: "Profile", icon: User },
  ];

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  };

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top Focus-First Vignette Dock (distinct from Organiser sidebar & Admin grid) */}
      <header className="vignette-canvas text-white border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-4 pb-3 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <BrandLogo inverted size="sm" />
              <span className="hidden sm:inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-white/12 text-[#F4A8C7] border border-white/15">
                Participant Pass Dock
              </span>
            </div>

            <div className="flex items-center gap-2.5">
              <Link
                href="/events"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#C23E73] hover:bg-[#86396E] text-white text-xs font-bold transition-colors"
              >
                <Compass className="w-3.5 h-3.5" />
                <span>Explore Events</span>
              </Link>

              {(user.role === "organiser" || user.role === "admin") && (
                <Link
                  href={user.role === "admin" ? "/admin" : "/organiser"}
                  className="px-3.5 py-2 rounded-xl bg-white/12 hover:bg-white/20 text-xs font-bold transition-colors"
                >
                  {user.role === "admin" ? "Admin Console" : "Organiser Hub"}
                </Link>
              )}

              <button
                type="button"
                onClick={handleLogout}
                className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white/85"
                title="Sign out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>

          <nav
            className="flex items-center gap-1.5 overflow-x-auto pb-1"
            aria-label="Participant navigation"
          >
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const active =
                tab.href === "/dashboard"
                  ? pathname === "/dashboard"
                  : pathname.startsWith(tab.href);
              return (
                <Link
                  key={tab.href}
                  href={tab.href}
                  className={cn(
                    "inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors",
                    active
                      ? "bg-white text-[#1D356D] shadow-sm"
                      : "text-white/80 hover:text-white hover:bg-white/10"
                  )}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                  {typeof tab.badge === "number" && tab.badge > 0 && (
                    <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-[#C23E73] text-white">
                      {tab.badge}
                    </span>
                  )}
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
