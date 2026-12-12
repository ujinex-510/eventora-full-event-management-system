import Link from "next/link";
import { BrandLogo } from "./brand-logo";

export function SiteFooter() {
  return (
    <footer className="vignette-canvas text-white border-t border-white/10 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14 grid grid-cols-1 md:grid-cols-12 gap-10">
        <div className="md:col-span-5 space-y-4">
          <BrandLogo inverted size="lg" />
          <p className="text-sm text-white/75 max-w-sm leading-relaxed">
            One Platform. Every Event. Zero Chaos. Designed for colleges, clubs, developer
            communities, and professional networks that need deterministic capacity control
            and frictionless check-ins.
          </p>
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/10 border border-white/15 text-xs text-white/85">
            <span className="w-2 h-2 rounded-full bg-[#C23E73]" />
            Powered by EVENTORA SmartFlow & QR SmartPass
          </div>
        </div>

        <div className="md:col-span-2 space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-[0.16em] text-[#F4A8C7]">
            Platform
          </h3>
          <ul className="space-y-2 text-sm text-white/75">
            <li>
              <Link href="/events" className="hover:text-white transition-colors">
                Explore Events
              </Link>
            </li>
            <li>
              <Link href="/about" className="hover:text-white transition-colors">
                Architecture & Research
              </Link>
            </li>
            <li>
              <Link href="/contact" className="hover:text-white transition-colors">
                Contact & Help
              </Link>
            </li>
          </ul>
        </div>

        <div className="md:col-span-2 space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-[0.16em] text-[#F4A8C7]">
            Workspaces
          </h3>
          <ul className="space-y-2 text-sm text-white/75">
            <li>
              <Link href="/dashboard" className="hover:text-white transition-colors">
                Participant Portal
              </Link>
            </li>
            <li>
              <Link href="/organiser" className="hover:text-white transition-colors">
                Organiser Hub
              </Link>
            </li>
            <li>
              <Link href="/admin" className="hover:text-white transition-colors">
                Admin Governance
              </Link>
            </li>
          </ul>
        </div>

        <div className="md:col-span-3 space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-[0.16em] text-[#F4A8C7]">
            Access
          </h3>
          <ul className="space-y-2 text-sm text-white/75">
            <li>
              <Link href="/login" className="hover:text-white transition-colors">
                Sign In to Account
              </Link>
            </li>
            <li>
              <Link href="/register" className="hover:text-white transition-colors">
                Create Account
              </Link>
            </li>
            <li>
              <Link href="/organiser/events/new" className="hover:text-white transition-colors">
                Host an Event
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-white/60">
          <span>© {new Date().getFullYear()} EVENTORA. Built for operational clarity.</span>
          <span>Palette: #1D356D · #52366F · #86396E · #C23E73</span>
        </div>
      </div>
    </footer>
  );
}
