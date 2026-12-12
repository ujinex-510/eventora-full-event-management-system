import Link from "next/link";
import { ArrowRight, CheckCircle2, Database, Layers, ShieldCheck, Users } from "lucide-react";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function AboutPage() {
  const user = await getCurrentUser();

  const problemsMapping = [
    {
      problem: "Fragmented forms, spreadsheets & WhatsApp broadcasts",
      impact: "Participants lose registration links, miss schedule changes, and cannot verify status.",
      solution:
        "Unified event catalog, structured registration ledger, and automatic in-app notification fan-out.",
    },
    {
      problem: "Manual capacity tracking & race-condition overbooking",
      impact: "Events accidentally confirm more attendees than physical or virtual seats permit.",
      solution:
        "SmartFlow backend capacity guards with PostgreSQL row locks (FOR UPDATE) & deterministic Event Health.",
    },
    {
      problem: "Dropped seats wasted when confirmed attendees cancel",
      impact: "Waitlisted applicants never hear back in time while seats remain empty at kickoff.",
      solution:
        "Atomic FIFO waitlist auto-promotion that activates the next candidate's QR SmartPass instantly.",
    },
    {
      problem: "Slow, spoofable paper/email check-ins at the door",
      impact: "Long queues, duplicate entries, and unauthorised roster exports across student clubs.",
      solution:
        "Zero-PII opaque QR SmartPass tokens verified server-side via Live Attendance Pulse with duplicate blocking.",
    },
  ];

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader user={user} />

      <section className="vignette-canvas text-white py-14 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto space-y-3">
          <span className="text-xs font-bold uppercase tracking-[0.16em] text-[#F4A8C7]">
            Problem Understanding & Architecture
          </span>
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight max-w-3xl">
            Why We Engineered EVENTORA Around Operational Reliability
          </h1>
          <p className="text-sm sm:text-base text-white/80 max-w-2xl leading-relaxed">
            Most event portals stop at displaying cards and collecting form rows. EVENTORA
            models the complete operational lifecycle—from seat locking and waitlist
            promotion to gate check-in and governance auditing.
          </p>
        </div>
      </section>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-12 space-y-14">
        {/* Personas */}
        <section className="space-y-6">
          <div>
            <span className="text-xs font-bold uppercase tracking-[0.16em] text-[#86396E]">
              Core User Personas (Desk Research & Domain Modeling)
            </span>
            <h2 className="text-2xl font-extrabold text-[#1D356D] mt-1">
              Three Distinct Roles, One Shared Source of Truth
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="hairline-card rounded-2xl p-6 bg-white space-y-3">
              <div className="w-10 h-10 rounded-xl bg-[#1D356D] text-white flex items-center justify-center">
                <Users className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-bold text-[#141D38]">A. Participant</h3>
              <p className="text-xs text-[#585C75] leading-relaxed">
                Students, developers, and professionals seeking clear discovery, transparent seat
                availability, immediate QR passes, and real-time waitlist updates.
              </p>
            </div>

            <div className="hairline-card rounded-2xl p-6 bg-white space-y-3">
              <div className="w-10 h-10 rounded-xl bg-[#86396E] text-white flex items-center justify-center">
                <Layers className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-bold text-[#141D38]">B. Event Organiser</h3>
              <p className="text-xs text-[#585C75] leading-relaxed">
                Club leads, conference coordinators, and workshop hosts needing draft/publish
                controls, approval workflows, CSV exports, announcements, and fast check-in.
              </p>
            </div>

            <div className="hairline-card rounded-2xl p-6 bg-white space-y-3">
              <div className="w-10 h-10 rounded-xl bg-[#C23E73] text-white flex items-center justify-center">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-bold text-[#141D38]">C. Super Admin</h3>
              <p className="text-xs text-[#585C75] leading-relaxed">
                Campus/platform governance leads auditing user roles, moderating policy-violating
                events, and configuring global capacity safety limits.
              </p>
            </div>
          </div>
        </section>

        {/* Problem to Solution Matrix */}
        <section className="space-y-6">
          <div>
            <span className="text-xs font-bold uppercase tracking-[0.16em] text-[#86396E]">
              Problem-to-Solution Mapping
            </span>
            <h2 className="text-2xl font-extrabold text-[#1D356D] mt-1">
              How Every Pain Point Maps to a Backend Guarantee
            </h2>
          </div>

          <div className="space-y-4">
            {problemsMapping.map((row) => (
              <div
                key={row.problem}
                className="hairline-card rounded-2xl p-6 bg-white grid grid-cols-1 md:grid-cols-3 gap-5 items-start"
              >
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#C23E73]">
                    Observed Challenge
                  </span>
                  <p className="text-sm font-bold text-[#141D38] mt-1">{row.problem}</p>
                </div>
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#585C75]">
                    Operational Impact
                  </span>
                  <p className="text-xs text-[#585C75] mt-1 leading-relaxed">{row.impact}</p>
                </div>
                <div className="p-3.5 rounded-xl bg-[#F7F6FB] border border-[#52366F]/12">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#1D356D] inline-flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    EVENTORA Solution
                  </span>
                  <p className="text-xs text-[#141D38] mt-1 leading-relaxed">
                    {row.solution}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Reasoned Tech Stack */}
        <section className="hairline-card rounded-3xl p-8 bg-white space-y-5">
          <div className="flex items-center gap-2">
            <Database className="w-5 h-5 text-[#86396E]" />
            <h2 className="text-xl font-extrabold text-[#1D356D]">
              Reasoned Technology Stack
            </h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
            {[
              {
                tech: "Next.js App Router + TypeScript",
                reason: "Server-first rendering, strict server-side role enforcement, and modular API/UI boundaries.",
              },
              {
                tech: "PostgreSQL + Supabase RLS & RPCs",
                reason: "Relational integrity (unique registration index, check-in FK) and atomic FOR UPDATE seat locks.",
              },
              {
                tech: "Zod Schema Validation",
                reason: "Consistent server-side validation on dates, capacity bounds, and profile inputs.",
              },
              {
                tech: "QRCode + Opaque 128-bit Tokens",
                reason: "Fast client-side QR rendering carrying zero PII inside the barcode.",
              },
              {
                tech: "Recharts Telemetry",
                reason: "Clean data visualizations backed strictly by live registration and check-in tables.",
              },
              {
                tech: "Dual-Mode Sandbox Support",
                reason: "Immediate zero-config evaluation locally alongside production-ready SQL migrations.",
              },
            ].map((item) => (
              <div key={item.tech} className="p-4 rounded-xl bg-[#F7F6FB] border border-[#52366F]/10">
                <p className="font-bold text-[#1D356D]">{item.tech}</p>
                <p className="text-[#585C75] mt-1 leading-relaxed">{item.reason}</p>
              </div>
            ))}
          </div>
          <div className="pt-2">
            <Link
              href="/events"
              className="inline-flex items-center gap-1.5 text-sm font-bold text-[#C23E73] hover:text-[#1D356D]"
            >
              <span>Explore the live system</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
