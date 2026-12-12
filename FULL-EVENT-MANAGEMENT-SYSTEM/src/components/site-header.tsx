"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowUpRight,
  Compass,
  Info,
  LayoutDashboard,
  LogOut,
  Menu,
  Shield,
  X,
} from "lucide-react";
import type { Profile } from "@/lib/types";
import { cn } from "@/lib/utils";
import { BrandLogo } from "./brand-logo";

interface SiteHeaderProps {
  user: Profile | null;
}

export function SiteHeader({ user }: SiteHeaderProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navLinks = [
    { href: "/", label: "Home" },
    { href: "/events", label: "Explore Events" },
    { href: "/about", label: "About" },
    { href: "/contact", label: "Contact" },
  ];

  const workspaceHref =
    user?.role === "admin"
      ? "/admin"
      : user?.role === "organiser"
        ? "/organiser"
        : "/dashboard";

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  };

  return (
    <header className="sticky top-0 z-40 w-full">
      <div className="bg-white/95 backdrop-blur-md border-b border-[#52366F]/12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <BrandLogo />

          <nav className="hidden md:flex items-center gap-1" aria-label="Primary navigation">
            {navLinks.map((item) => {
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "px-3.5 py-2 rounded-lg text-sm font-medium transition-colors",
                    active
                      ? "bg-[#52366F]/10 text-[#1D356D] font-semibold"
                      : "text-[#585C75] hover:text-[#1D356D] hover:bg-[#52366F]/5"
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="hidden md:flex items-center gap-2.5">
            {user ? (
              <>
                <Link
                  href="/dashboard"
                  className="px-3 py-2 rounded-lg text-xs font-semibold text-[#585C75] hover:text-[#1D356D] hover:bg-[#52366F]/5"
                >
                  Participant View
                </Link>
                <Link
                  href={workspaceHref}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1D356D] hover:bg-[#52366F] text-white text-sm font-semibold transition-colors shadow-sm"
                >
                  {user.role === "admin" ? (
                    <Shield className="w-4 h-4 text-[#F4A8C7]" />
                  ) : (
                    <LayoutDashboard className="w-4 h-4 text-[#F4A8C7]" />
                  )}
                  <span>
                    {user.role === "admin"
                      ? "Admin Console"
                      : user.role === "organiser"
                        ? "Organiser Hub"
                        : "My Dashboard"}
                  </span>
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="p-2 rounded-xl border border-[#52366F]/15 text-[#585C75] hover:text-[#C23E73] hover:border-[#C23E73]/30 transition-colors"
                  title="Sign out"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  className="px-4 py-2 rounded-xl text-sm font-semibold text-[#1D356D] hover:bg-[#52366F]/8 transition-colors"
                >
                  Login
                </Link>
                <Link
                  href="/register"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#C23E73] hover:bg-[#86396E] text-white text-sm font-semibold transition-colors shadow-sm"
                >
                  <span>Get Started</span>
                  <ArrowUpRight className="w-4 h-4" />
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            className="md:hidden p-2 rounded-lg border border-[#52366F]/20 text-[#1D356D]"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {mobileOpen && (
          <div className="md:hidden border-t border-[#52366F]/10 bg-white px-4 py-4 space-y-2">
            {navLinks.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-2 px-3 py-2.5 rounded-lg text-sm font-medium text-[#1D356D] hover:bg-[#52366F]/5"
              >
                {item.href === "/events" && <Compass className="w-4 h-4 text-[#86396E]" />}
                {item.href === "/about" && <Info className="w-4 h-4 text-[#86396E]" />}
                <span>{item.label}</span>
              </Link>
            ))}
            <div className="pt-2 border-t border-[#52366F]/10 flex flex-col gap-2">
              {user ? (
                <>
                  <Link
                    href={workspaceHref}
                    onClick={() => setMobileOpen(false)}
                    className="w-full text-center px-4 py-2.5 rounded-xl bg-[#1D356D] text-white text-sm font-semibold"
                  >
                    Open Workspace ({user.role})
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full px-4 py-2 rounded-xl border border-[#52366F]/20 text-sm font-semibold text-[#C23E73]"
                  >
                    Sign Out
                  </button>
                </>
              ) : (
                <>
                  <Link
                    href="/login"
                    onClick={() => setMobileOpen(false)}
                    className="w-full text-center px-4 py-2.5 rounded-xl border border-[#52366F]/20 text-sm font-semibold text-[#1D356D]"
                  >
                    Login
                  </Link>
                  <Link
                    href="/register"
                    onClick={() => setMobileOpen(false)}
                    className="w-full text-center px-4 py-2.5 rounded-xl bg-[#C23E73] text-white text-sm font-semibold"
                  >
                    Get Started
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
