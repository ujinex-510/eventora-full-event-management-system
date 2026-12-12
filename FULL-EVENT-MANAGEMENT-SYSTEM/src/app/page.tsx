import Link from "next/link";
import {
  ArrowRight,
  Compass,
  Layers,
  QrCode,
  ShieldCheck,
  Sparkles,
  Ticket,
  Users,
  Zap,
} from "lucide-react";
import { EventCard } from "@/components/event-card";
import {
  PersonaPerspectiveSwitcher,
  SmartFlowInteractiveRail,
} from "@/components/landing-interactive";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { getCurrentUser } from "@/lib/auth";
import { getPlatformStats, listPublishedEvents } from "@/lib/repository";
import { EVENT_CATEGORIES } from "@/lib/seed-data";
import { formatShortDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function LandingPage() {
  const [user, stats, events] = await Promise.all([
    getCurrentUser(),
    getPlatformStats(),
    listPublishedEvents({ sort: "upcoming" }),
  ]);

  const spotlight = events[0];
  const secondary = events.slice(1, 3);
  const waitlistShowcase = events.find((e) => e.health.waitlistedCount > 0) ?? events[1];

  const categoryCounts = new Map<string, number>();
  for (const ev of events) {
    categoryCounts.set(ev.category, (categoryCounts.get(ev.category) ?? 0) + 1);
  }

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader user={user} />

      <main className="flex-1">
        {/* HERO SECTION — Asymmetric 65/35 Twilight Vignette Stage */}
        <section className="vignette-canvas subtle-grid text-white relative overflow-hidden">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16 lg:py-22 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/15 text-xs font-semibold text-[#F4A8C7]">
                <Sparkles className="w-3.5 h-3.5" />
                <span>One Platform. Every Event. Zero Chaos.</span>
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-[54px] font-extrabold tracking-tight leading-[1.08]">
                Every Great Experience Starts With One Event.
              </h1>

              <p className="text-base sm:text-lg text-white/80 max-w-2xl leading-relaxed">
                Discover opportunities, connect with communities and manage every event
                from one intelligent platform—backed by atomic seat locks, automated
                waitlists, and QR SmartPass check-ins.
              </p>

              <div className="flex flex-wrap items-center gap-3.5 pt-2">
                <Link
                  href="/events"
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#C23E73] hover:bg-[#a93362] text-white font-bold text-sm shadow-lg transition-colors"
                >
                  <Compass className="w-4 h-4" />
                  <span>Explore Events</span>
                </Link>
                <Link
                  href={user?.role === "organiser" || user?.role === "admin" ? "/organiser" : "/register?role=organiser"}
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-white/10 hover:bg-white/18 border border-white/20 text-white font-bold text-sm transition-colors"
                >
                  <span>Start Organising</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>

              {/* Live Platform Statistics Strip from actual DB records */}
              <div className="pt-6 border-t border-white/15">
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-white/65">
                    Live Platform Metrics
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  <div className="p-3.5 rounded-2xl bg-white/8 border border-white/12">
                    <p className="text-2xl font-extrabold font-mono">{stats.publishedEvents}</p>
                    <p className="text-xs text-white/70 mt-0.5">Published Events</p>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-white/8 border border-white/12">
                    <p className="text-2xl font-extrabold font-mono">{stats.totalParticipants}</p>
                    <p className="text-xs text-white/70 mt-0.5">Participants</p>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-white/8 border border-white/12">
                    <p className="text-2xl font-extrabold font-mono">{stats.activeOrganisers}</p>
                    <p className="text-xs text-white/70 mt-0.5">Active Organisers</p>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-white/8 border border-white/12">
                    <p className="text-2xl font-extrabold font-mono">{stats.successfulRegistrations}</p>
                    <p className="text-xs text-white/70 mt-0.5">Confirmed Seats</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Architectural SmartPass & Live Event Stack */}
            <div className="lg:col-span-5 space-y-4">
              {spotlight && (
                <div className="rounded-3xl bg-[#101B3B]/80 border border-white/15 p-5 shadow-2xl space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#F4A8C7]">
                      <Ticket className="w-3.5 h-3.5" />
                      Next Live Event
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#C23E73] text-white">
                      {spotlight.health.status}
                    </span>
                  </div>

                  <div>
                    <p className="text-xs text-white/65">{spotlight.category}</p>
                    <h2 className="text-lg font-bold mt-0.5 leading-snug">{spotlight.title}</h2>
                    <p className="text-xs text-white/75 mt-1">
                      {formatShortDate(spotlight.start_at)} · {spotlight.venue}
                    </p>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <span className="text-white/75">SmartFlow Capacity</span>
                      <span className="font-mono font-semibold text-[#F4A8C7]">
                        {spotlight.health.confirmedCount}/{spotlight.capacity} booked
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#C23E73]"
                        style={{ width: `${spotlight.health.seatUtilizationPct}%` }}
                      />
                    </div>
                  </div>

                  <div className="pt-2 flex items-center justify-between gap-3">
                    <span className="font-mono text-[11px] text-white/70">
                      QR SmartPass Issued on Confirm
                    </span>
                    <Link
                      href={`/events/${spotlight.slug}`}
                      className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-white text-[#1D356D] hover:bg-[#F4A8C7] text-xs font-bold transition-colors"
                    >
                      <span>Inspect</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              )}

              {waitlistShowcase && (
                <div className="rounded-2xl bg-white/10 border border-white/15 p-4 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-[#86396E] flex items-center justify-center shrink-0">
                      <Zap className="w-5 h-5 text-white" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-[#F4A8C7]">
                        SmartFlow Waitlist Active
                      </p>
                      <p className="text-sm font-bold truncate">{waitlistShowcase.title}</p>
                      <p className="text-xs text-white/75">
                        {waitlistShowcase.health.waitlistedCount} waitlisted · Auto-promotes on cancel
                      </p>
                    </div>
                  </div>
                  <Link
                    href={`/events/${waitlistShowcase.slug}`}
                    className="px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-xs font-semibold shrink-0"
                  >
                    Try Flow
                  </Link>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* FEATURED EVENTS — Asymmetric 1+2 Matrix */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <span className="text-xs font-bold uppercase tracking-[0.16em] text-[#86396E]">
                Curated Live Catalogue
              </span>
              <h2 className="text-3xl font-extrabold text-[#1D356D] tracking-tight mt-1">
                Featured Upcoming Events
              </h2>
            </div>
            <Link
              href="/events"
              className="inline-flex items-center gap-1.5 text-sm font-bold text-[#1D356D] hover:text-[#C23E73]"
            >
              <span>View all {events.length} published events</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {events.length === 0 ? (
            <div className="hairline-card rounded-3xl p-10 text-center text-[#585C75]">
              No published events yet. Sign in as an organiser to publish your first event.
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              <div className="lg:col-span-7">
                {spotlight && <EventCard event={spotlight} variant="spotlight" />}
              </div>
              <div className="lg:col-span-5 flex flex-col gap-5 justify-between">
                {secondary.map((ev) => (
                  <EventCard key={ev.id} event={ev} variant="horizontal" />
                ))}
                <Link
                  href="/events"
                  className="vignette-ticket text-white rounded-2xl p-5 flex items-center justify-between gap-4 hover:opacity-95 transition-opacity"
                >
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-[#F4A8C7]">
                      Full Discovery Index
                    </p>
                    <p className="text-base font-bold mt-0.5">
                      Filter across {EVENT_CATEGORIES.length} categories & event modes
                    </p>
                  </div>
                  <ArrowRight className="w-5 h-5 shrink-0" />
                </Link>
              </div>
            </div>
          )}
        </section>

        {/* HOW IT WORKS + SIGNATURE USP: EVENTORA SMARTFLOW */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 py-14 border-t border-[#52366F]/10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start mb-12">
            <div className="lg:col-span-4">
              <span className="text-xs font-bold uppercase tracking-[0.16em] text-[#C23E73]">
                How It Works
              </span>
              <h2 className="text-3xl font-extrabold text-[#1D356D] tracking-tight mt-1">
                Three frictionless steps from discovery to venue entry
              </h2>
            </div>

            <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-3 gap-4">
              {[
                {
                  num: "01",
                  title: "Discover an event",
                  desc: "Filter live events by category, online/offline mode, date window, and real seat availability.",
                  icon: Compass,
                },
                {
                  num: "02",
                  title: "Register & get your pass",
                  desc: "SmartFlow locks your seat or queues you on the FIFO waitlist, minting an opaque QR SmartPass.",
                  icon: QrCode,
                },
                {
                  num: "03",
                  title: "Participate & connect",
                  desc: "Receive organiser announcements in-app and check in cleanly with duplicate-safe QR scanning.",
                  icon: Users,
                },
              ].map((step) => {
                const Icon = step.icon;
                return (
                  <div
                    key={step.num}
                    className="hairline-card rounded-2xl p-5 bg-white flex flex-col justify-between gap-4"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-bold text-[#86396E]">
                        STEP {step.num}
                      </span>
                      <Icon className="w-4 h-4 text-[#1D356D]" />
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-[#141D38]">{step.title}</h3>
                      <p className="text-xs text-[#585C75] mt-1.5 leading-relaxed">
                        {step.desc}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <SmartFlowInteractiveRail />
        </section>

        {/* POPULAR CATEGORIES */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
          <div className="flex items-center justify-between gap-4 mb-6">
            <div>
              <span className="text-xs font-bold uppercase tracking-[0.16em] text-[#86396E]">
                Browse By Track
              </span>
              <h2 className="text-2xl font-extrabold text-[#1D356D] mt-1">
                Popular Event Categories
              </h2>
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
            {EVENT_CATEGORIES.map((category) => (
              <Link
                key={category}
                href={`/events?category=${encodeURIComponent(category)}`}
                className="hairline-card rounded-2xl p-4 bg-white hover:border-[#C23E73]/50 transition-colors flex items-center justify-between gap-2 group"
              >
                <div>
                  <p className="text-sm font-bold text-[#141D38] group-hover:text-[#C23E73] transition-colors">
                    {category}
                  </p>
                  <p className="text-xs text-[#585C75] mt-0.5">
                    {categoryCounts.get(category) ?? 0} live
                  </p>
                </div>
                <ArrowRight className="w-4 h-4 text-[#86396E] shrink-0 group-hover:translate-x-0.5 transition-transform" />
              </Link>
            ))}
          </div>
        </section>

        {/* WHY EVENTORA + INTERACTIVE PERSONA PERSPECTIVES */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-10">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="p-6 rounded-2xl bg-[#1D356D] text-white space-y-2">
              <ShieldCheck className="w-6 h-6 text-[#F4A8C7]" />
              <h3 className="text-lg font-bold">Server-Enforced Permissions</h3>
              <p className="text-xs text-white/80 leading-relaxed">
                Every role guard, organiser ownership rule, and Row Level Security policy is
                verified server-side—not just hidden in the UI.
              </p>
            </div>
            <div className="p-6 rounded-2xl bg-[#52366F] text-white space-y-2">
              <Layers className="w-6 h-6 text-[#F4A8C7]" />
              <h3 className="text-lg font-bold">Zero Fragmented Spreadsheets</h3>
              <p className="text-xs text-white/80 leading-relaxed">
                Replace disconnected Google Forms, manual waitlist sheets, and ad-hoc chat
                blasts with one auditable source of truth.
              </p>
            </div>
            <div className="p-6 rounded-2xl bg-[#86396E] text-white space-y-2">
              <Zap className="w-6 h-6 text-[#F4A8C7]" />
              <h3 className="text-lg font-bold">Transparent Event Health</h3>
              <p className="text-xs text-white/80 leading-relaxed">
                Clear rule-based indicators—Healthy, Filling Fast, Fully Booked, Closed—explain
                exact capacity and deadline posture.
              </p>
            </div>
          </div>

          <PersonaPerspectiveSwitcher />
        </section>

        {/* COMMUNITY USE CASES */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
            <div>
              <span className="text-xs font-bold uppercase tracking-[0.16em] text-[#86396E]">
                Built For Real Operations
              </span>
              <h2 className="text-2xl font-extrabold text-[#1D356D] mt-1">
                Built for Campus Clubs, Hackathons & Tech Summits
              </h2>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {[
              {
                quote:
                  "Auto-promoting waitlisted builders the moment a confirmed attendee drops out keeps cohorts at 100% seat utilization without manual spreadsheets.",
                author: "College Hackathons & Sprints",
                org: "SmartFlow Capacity + FIFO Waitlist",
              },
              {
                quote:
                  "Having QR SmartPasses, venue updates, and approval statuses in one unified portal eliminates digging through scattered email threads at check-in.",
                author: "Technical Conferences & Workshops",
                org: "Opaque QR SmartPass + Announcements",
              },
              {
                quote:
                  "Duplicate check-in blocking and formula-safe CSV exports give organising committees clean, auditable records from registration to gate entry.",
                author: "Student Clubs & Founder Collectives",
                org: "Live Attendance Pulse + RBAC",
              },
            ].map((t) => (
              <div
                key={t.author}
                className="hairline-card rounded-2xl p-6 bg-white flex flex-col justify-between gap-4"
              >
                <p className="text-sm text-[#141D38] leading-relaxed">{t.quote}</p>
                <div className="pt-3 border-t border-[#52366F]/10">
                  <p className="text-xs font-bold text-[#1D356D]">{t.author}</p>
                  <p className="text-[11px] text-[#585C75]">{t.org}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* FINAL CTA */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-16">
          <div className="vignette-canvas rounded-3xl p-8 sm:p-12 text-white flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
            <div className="max-w-2xl space-y-2">
              <span className="text-xs font-bold uppercase tracking-[0.16em] text-[#F4A8C7]">
                Ready to Launch
              </span>
              <h2 className="text-3xl font-extrabold tracking-tight">
                Run every event from discovery to check-in without chaos.
              </h2>
              <p className="text-sm text-white/80">
                Create your participant or organiser account in seconds, or explore upcoming
                events live on the platform.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <Link
                href="/register"
                className="px-6 py-3.5 rounded-xl bg-[#C23E73] hover:bg-[#a93362] text-white font-bold text-sm transition-colors"
              >
                Get Started Free
              </Link>
              <Link
                href="/events"
                className="px-6 py-3.5 rounded-xl bg-white text-[#1D356D] hover:bg-[#F4A8C7] font-bold text-sm transition-colors"
              >
                Browse Events
              </Link>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
