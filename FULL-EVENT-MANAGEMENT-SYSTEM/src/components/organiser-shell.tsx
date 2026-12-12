"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  CalendarPlus,
  ClipboardList,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu,
  QrCode,
  Shield,
  Users,
  X,
} from "lucide-react";
import type { Profile } from "@/lib/types";
import { cn } from "@/lib/utils";
import { BrandLogo } from "./brand-logo";

export function OrganiserShell({
  user,
  children,
}: {
  user: Profile;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const navItems = [
    { href: "/organiser", label: "Mission Control", icon: LayoutDashboard, exact: true },
    { href: "/organiser/events/new", label: "Create Event", icon: CalendarPlus },
    { href: "/organiser/events", label: "Manage Events", icon: FolderKanban, exact: true },
    { href: "/organiser/registrations", label: "Registrations", icon: ClipboardList },
    { href: "/organiser/participants", label: "Participants", icon: Users },
    { href: "/organiser/check-in", label: "Live Check-In", icon: QrCode },
    { href: "/organiser/announcements", label: "Announcements", icon: Megaphone },
    { href: "/organiser/analytics", label: "Event Analytics", icon: BarChart3 },
  ];

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  };

  const railContent = (
    <div className="flex flex-col h-full justify-between p-5 text-white">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <BrandLogo inverted size="sm" />
          <button
            type="button"
            onClick={() => setDrawerOpen(false)}
            className="lg:hidden p-1.5 rounded-lg bg-white/10"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-3 rounded-2xl bg-white/10 border border-white/15">
          <p className="text-[10px] font-bold uppercase tracking-widest text-[#F4A8C7]">
            Organiser Studio
          </p>
          <p className="text-sm font-bold truncate mt-0.5">{user.full_name}</p>
          <p className="text-[11px] text-white/70 truncate">
            {user.organization || "Event Organiser"}
          </p>
        </div>

        <nav className="space-y-1" aria-label="Organiser navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = item.exact
              ? pathname === item.href
              : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setDrawerOpen(false)}
                className={cn(
                  "flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-colors",
                  active
                    ? "bg-[#C23E73] text-white shadow-sm"
                    : "text-white/80 hover:text-white hover:bg-white/10"
                )}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="space-y-2 pt-5 border-t border-white/15">
        {user.role === "admin" && (
          <Link
            href="/admin"
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/18 text-xs font-semibold"
          >
            <Shield className="w-3.5 h-3.5 text-[#F4A8C7]" />
            <span>Admin Console</span>
          </Link>
        )}
        <Link
          href="/events"
          className="block px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/18 text-xs font-semibold text-center"
        >
          Public Discovery
        </Link>
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl border border-white/15 hover:bg-white/10 text-xs font-semibold text-white/85"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F7F6FB]">
      {/* Desktop Left Vignette Rail */}
      <aside className="hidden lg:block w-64 shrink-0 vignette-rail sticky top-0 h-screen">
        {railContent}
      </aside>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-64 vignette-rail h-full">{railContent}</div>
          <div
            className="flex-1 bg-black/50"
            onClick={() => setDrawerOpen(false)}
          />
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        <header className="lg:hidden bg-white border-b border-[#52366F]/12 px-4 h-14 flex items-center justify-between">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="p-2 rounded-lg border border-[#52366F]/20 text-[#1D356D]"
            aria-label="Open organiser menu"
          >
            <Menu className="w-4 h-4" />
          </button>
          <span className="text-sm font-extrabold text-[#1D356D]">
            Organiser Mission Control
          </span>
          <Link
            href="/organiser/events/new"
            className="px-3 py-1.5 rounded-lg bg-[#C23E73] text-white text-xs font-bold"
          >
            + Event
          </Link>
        </header>

        <main className="flex-1 p-5 sm:p-8 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
