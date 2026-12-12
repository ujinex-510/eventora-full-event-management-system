import Link from "next/link";
import { Activity, ArrowRight, ShieldAlert, Users } from "lucide-react";
import { OrganiserCapacityChart } from "@/components/organiser-charts";
import { EventHealthBadge, PublicationStatusBadge } from "@/components/status-badge";
import { getCurrentUser } from "@/lib/auth";
import { getAdminOverview } from "@/lib/repository";
import { formatRelativeTime } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const user = (await getCurrentUser())!;
  const data = await getAdminOverview(user);

  const publishedCount = data.events.filter(
    (e) => e.publication_status === "published"
  ).length;
  const suspendedCount = data.events.filter(
    (e) => e.publication_status === "suspended"
  ).length;
  const confirmedTotal = data.registrations.filter((r) =>
    ["confirmed", "attended"].includes(r.status)
  ).length;

  const chartData = data.events.slice(0, 6).map((ev) => ({
    name: ev.title.length > 16 ? `${ev.title.slice(0, 15)}…` : ev.title,
    confirmed: ev.health.confirmedCount,
    waitlisted: ev.health.waitlistedCount,
    attended: ev.health.attendedCount,
    capacity: ev.capacity,
  }));

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-[0.16em] text-[#C23E73]">
            Platform Governance
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#1D356D] mt-0.5">
            Super Admin Console
          </h1>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link
            href="/admin/events"
            className="px-4 py-2 rounded-xl bg-[#1D356D] text-white text-xs font-bold"
          >
            Moderate Events
          </Link>
          <Link
            href="/admin/users"
            className="px-4 py-2 rounded-xl bg-[#C23E73] text-white text-xs font-bold"
          >
            Manage Roles
          </Link>
        </div>
      </div>

      {/* Platform-wide KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {[
          { label: "Total Users", value: data.profiles.length, color: "text-[#1D356D]" },
          { label: "Total Events", value: data.events.length, color: "text-[#52366F]" },
          { label: "Published Live", value: publishedCount, color: "text-emerald-700" },
          { label: "Confirmed Seats", value: confirmedTotal, color: "text-[#86396E]" },
          { label: "Suspended", value: suspendedCount, color: "text-rose-700" },
        ].map((k) => (
          <div key={k.label} className="hairline-card rounded-2xl p-4 bg-white">
            <p className="text-[11px] font-semibold text-[#585C75]">{k.label}</p>
            <p className={`text-2xl font-extrabold font-mono mt-1 ${k.color}`}>
              {k.value}
            </p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 hairline-card rounded-2xl p-6 bg-white space-y-3">
          <h2 className="text-base font-extrabold text-[#1D356D]">
            Platform Event Capacity & Check-In Load
          </h2>
          <OrganiserCapacityChart data={chartData} />
        </div>

        <div className="lg:col-span-5 hairline-card rounded-2xl p-6 bg-white space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold text-[#1D356D] inline-flex items-center gap-2">
              <Activity className="w-4 h-4 text-[#C23E73]" />
              Recent Platform Audit Logs
            </h2>
            <Link
              href="/admin/analytics"
              className="text-xs font-bold text-[#C23E73] hover:underline"
            >
              All Logs →
            </Link>
          </div>

          <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
            {data.auditLogs.slice(0, 8).map((log) => (
              <div
                key={log.id}
                className="p-3 rounded-xl bg-[#F7F6FB] border border-[#52366F]/10 text-xs flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <p className="font-mono font-bold text-[#1D356D] truncate">
                    {log.action}
                  </p>
                  <p className="text-[11px] text-[#585C75] truncate">
                    {log.entity_type} · {log.entity_id.slice(0, 12)}…
                  </p>
                </div>
                <span className="text-[10px] font-mono text-[#585C75] shrink-0">
                  {formatRelativeTime(log.created_at)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Snapshot of Events & Users */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="hairline-card rounded-2xl p-6 bg-white space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold text-[#1D356D] inline-flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-[#86396E]" />
              Events Snapshot
            </h2>
            <Link
              href="/admin/events"
              className="inline-flex items-center gap-1 text-xs font-bold text-[#1D356D] hover:text-[#C23E73]"
            >
              <span>Moderate</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="space-y-2.5">
            {data.events.slice(0, 4).map((ev) => (
              <div
                key={ev.id}
                className="p-3.5 rounded-xl bg-[#F7F6FB] border border-[#52366F]/10 flex items-center justify-between gap-3 text-xs"
              >
                <div className="min-w-0">
                  <p className="font-bold text-[#141D38] truncate">{ev.title}</p>
                  <p className="text-[11px] text-[#585C75]">
                    {ev.organiser?.full_name} · {ev.health.confirmedCount}/{ev.capacity}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <PublicationStatusBadge status={ev.publication_status} />
                  <EventHealthBadge status={ev.health.status} />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="hairline-card rounded-2xl p-6 bg-white space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold text-[#1D356D] inline-flex items-center gap-2">
              <Users className="w-4 h-4 text-[#86396E]" />
              Users & Roles
            </h2>
            <Link
              href="/admin/users"
              className="inline-flex items-center gap-1 text-xs font-bold text-[#1D356D] hover:text-[#C23E73]"
            >
              <span>Manage</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="space-y-2.5">
            {data.profiles.slice(0, 5).map((p) => (
              <div
                key={p.id}
                className="p-3.5 rounded-xl bg-[#F7F6FB] border border-[#52366F]/10 flex items-center justify-between gap-3 text-xs"
              >
                <div className="min-w-0">
                  <p className="font-bold text-[#141D38] truncate">{p.full_name}</p>
                  <p className="text-[11px] text-[#585C75] truncate">{p.email}</p>
                </div>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase bg-[#1D356D]/10 text-[#1D356D]">
                  {p.role}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
