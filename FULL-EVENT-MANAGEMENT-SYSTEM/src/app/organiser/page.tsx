import Link from "next/link";
import {
  ArrowRight,
  CalendarPlus,
  CheckCircle2,
  ClipboardList,
  QrCode,
  Users,
} from "lucide-react";
import {
  OrganiserCapacityChart,
  RegistrationTrendChart,
} from "@/components/organiser-charts";
import { EventHealthBadge, PublicationStatusBadge, RegistrationStatusBadge } from "@/components/status-badge";
import { getCurrentUser } from "@/lib/auth";
import {
  listOrganiserEvents,
  listOrganiserRegistrations,
} from "@/lib/repository";
import { formatRelativeTime, formatShortDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function OrganiserDashboardPage() {
  const user = (await getCurrentUser())!;
  const [events, registrations] = await Promise.all([
    user.role === "admin"
      ? listOrganiserEvents(user.id)
      : listOrganiserEvents(user.id),
    listOrganiserRegistrations(user),
  ]);

  // If admin visits /organiser, listOrganiserRegistrations scopes all; events should match
  const publishedEvents = events.filter((e) => e.publication_status === "published");
  const confirmedRegs = registrations.filter((r) =>
    ["confirmed", "attended"].includes(r.status)
  );
  const waitlistedRegs = registrations.filter((r) => r.status === "waitlisted");
  const attendedRegs = registrations.filter((r) => r.status === "attended");
  const attendancePct =
    confirmedRegs.length > 0
      ? Math.round((attendedRegs.length / confirmedRegs.length) * 100)
      : 0;

  const chartData = events.slice(0, 6).map((ev) => ({
    name: ev.title.length > 16 ? `${ev.title.slice(0, 15)}…` : ev.title,
    confirmed: ev.health.confirmedCount,
    waitlisted: ev.health.waitlistedCount,
    attended: ev.health.attendedCount,
    capacity: ev.capacity,
  }));

  const trendMap = new Map<string, number>();
  for (const r of [...registrations].reverse()) {
    const label = formatShortDate(r.registered_at);
    trendMap.set(label, (trendMap.get(label) ?? 0) + 1);
  }
  const trendData = Array.from(trendMap.entries()).map(([date, count]) => ({
    date,
    registrations: count,
  }));

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-[0.16em] text-[#86396E]">
            Organiser Mission Control
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#1D356D] mt-0.5">
            Operational Overview
          </h1>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Link
            href="/organiser/check-in"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1D356D] hover:bg-[#52366F] text-white text-xs font-bold transition-colors"
          >
            <QrCode className="w-4 h-4 text-[#F4A8C7]" />
            <span>Open Check-In Scanner</span>
          </Link>
          <Link
            href="/organiser/events/new"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#C23E73] hover:bg-[#86396E] text-white text-xs font-bold transition-colors"
          >
            <CalendarPlus className="w-4 h-4" />
            <span>Create Event</span>
          </Link>
        </div>
      </div>

      {/* KPI Matrix */}
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
        {[
          { label: "Total Events", value: events.length, color: "text-[#1D356D]" },
          { label: "Published", value: publishedEvents.length, color: "text-emerald-700" },
          { label: "Registrations", value: registrations.length, color: "text-[#52366F]" },
          { label: "Confirmed", value: confirmedRegs.length, color: "text-[#1D356D]" },
          { label: "Waitlisted", value: waitlistedRegs.length, color: "text-[#86396E]" },
          { label: "Attendance %", value: `${attendancePct}%`, color: "text-[#C23E73]" },
        ].map((kpi) => (
          <div key={kpi.label} className="hairline-card rounded-2xl p-4 bg-white">
            <p className="text-[11px] font-semibold text-[#585C75]">{kpi.label}</p>
            <p className={`text-2xl font-extrabold font-mono mt-1 ${kpi.color}`}>
              {kpi.value}
            </p>
          </div>
        ))}
      </div>

      {/* Real Database-Backed Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 hairline-card rounded-2xl p-6 bg-white space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-extrabold text-[#1D356D]">
                Seat Utilization & Attendance by Event
              </h2>
              <p className="text-xs text-[#585C75]">
                Computed directly from live registrations and check-in records
              </p>
            </div>
          </div>
          <OrganiserCapacityChart data={chartData} />
        </div>

        <div className="lg:col-span-5 hairline-card rounded-2xl p-6 bg-white space-y-3">
          <div>
            <h2 className="text-base font-extrabold text-[#1D356D]">
              Registration Trends
            </h2>
            <p className="text-xs text-[#585C75]">Daily registration volume</p>
          </div>
          <RegistrationTrendChart data={trendData} />
        </div>
      </div>

      {/* Event Health Matrix & Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 hairline-card rounded-2xl p-6 bg-white space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold text-[#1D356D]">
              Upcoming Events & Health
            </h2>
            <Link
              href="/organiser/events"
              className="text-xs font-bold text-[#C23E73] hover:underline"
            >
              Manage Events →
            </Link>
          </div>

          {events.length === 0 ? (
            <p className="text-xs text-[#585C75]">
              You haven&apos;t created any events yet.
            </p>
          ) : (
            <div className="space-y-3">
              {events.slice(0, 5).map((ev) => (
                <div
                  key={ev.id}
                  className="p-4 rounded-xl bg-[#F7F6FB] border border-[#52366F]/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <PublicationStatusBadge status={ev.publication_status} />
                      <EventHealthBadge status={ev.health.status} />
                    </div>
                    <p className="text-sm font-bold text-[#141D38]">{ev.title}</p>
                    <p className="text-xs text-[#585C75]">
                      {ev.health.confirmedCount}/{ev.capacity} confirmed ·{" "}
                      {ev.health.waitlistedCount} waitlisted · {ev.health.deadlineLabel}
                    </p>
                  </div>
                  <Link
                    href={`/organiser/events/${ev.id}/edit`}
                    className="inline-flex items-center gap-1 text-xs font-bold text-[#1D356D] hover:text-[#C23E73] shrink-0"
                  >
                    <span>Edit</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 hairline-card rounded-2xl p-6 bg-white space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold text-[#1D356D] inline-flex items-center gap-2">
              <ClipboardList className="w-4 h-4 text-[#C23E73]" />
              Recent Registration Activity
            </h2>
            <Link
              href="/organiser/registrations"
              className="text-xs font-bold text-[#1D356D] hover:text-[#C23E73]"
            >
              View Table
            </Link>
          </div>

          {registrations.length === 0 ? (
            <p className="text-xs text-[#585C75]">No registration activity yet.</p>
          ) : (
            <div className="space-y-2.5">
              {registrations.slice(0, 6).map((reg) => (
                <div
                  key={reg.id}
                  className="p-3.5 rounded-xl bg-[#F7F6FB] border border-[#52366F]/10 flex items-center justify-between gap-3 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-bold text-[#141D38] truncate inline-flex items-center gap-1.5">
                      {reg.status === "attended" ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      ) : (
                        <Users className="w-3.5 h-3.5 text-[#86396E] shrink-0" />
                      )}
                      <span className="truncate">{reg.participant?.full_name}</span>
                    </p>
                    <p className="text-[#585C75] truncate mt-0.5">{reg.event?.title}</p>
                  </div>
                  <div className="text-right shrink-0 space-y-1">
                    <RegistrationStatusBadge status={reg.status} />
                    <p className="text-[10px] font-mono text-[#585C75]">
                      {formatRelativeTime(reg.registered_at)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
