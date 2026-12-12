import { BarChart3 } from "lucide-react";
import {
  OrganiserCapacityChart,
  RegistrationTrendChart,
} from "@/components/organiser-charts";
import { EventHealthBadge } from "@/components/status-badge";
import { getCurrentUser } from "@/lib/auth";
import { listOrganiserEvents, listOrganiserRegistrations } from "@/lib/repository";
import { formatShortDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function OrganiserAnalyticsPage() {
  const user = (await getCurrentUser())!;
  const [events, registrations] = await Promise.all([
    listOrganiserEvents(user.id),
    listOrganiserRegistrations(user),
  ]);

  const chartData = events.map((ev) => ({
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
      <div>
        <h1 className="text-2xl font-extrabold text-[#1D356D] inline-flex items-center gap-2">
          <BarChart3 className="w-6 h-6 text-[#C23E73]" />
          Event Analytics & Health Breakdown
        </h1>
        <p className="text-xs text-[#585C75] mt-0.5">
          All metrics and charts are generated exclusively from persisted database records.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="hairline-card rounded-2xl p-6 bg-white space-y-3">
          <h2 className="text-base font-extrabold text-[#1D356D]">
            Capacity vs Waitlist & Attendance
          </h2>
          <OrganiserCapacityChart data={chartData} />
        </div>

        <div className="hairline-card rounded-2xl p-6 bg-white space-y-3">
          <h2 className="text-base font-extrabold text-[#1D356D]">
            Registration Velocity Over Time
          </h2>
          <RegistrationTrendChart data={trendData} />
        </div>
      </div>

      <div className="hairline-card rounded-2xl bg-white overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-[#F7F6FB] border-b border-[#52366F]/12 text-[#1D356D]">
            <tr>
              <th className="py-3.5 px-4 font-bold">Event</th>
              <th className="py-3.5 px-4 font-bold">Health Status</th>
              <th className="py-3.5 px-4 font-bold">Seat Utilisation</th>
              <th className="py-3.5 px-4 font-bold">Confirmed</th>
              <th className="py-3.5 px-4 font-bold">Waitlisted</th>
              <th className="py-3.5 px-4 font-bold">Checked In</th>
              <th className="py-3.5 px-4 font-bold">Closes In</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#52366F]/10">
            {events.map((ev) => (
              <tr key={ev.id}>
                <td className="py-3.5 px-4 font-bold text-[#141D38]">{ev.title}</td>
                <td className="py-3.5 px-4">
                  <EventHealthBadge status={ev.health.status} />
                </td>
                <td className="py-3.5 px-4 font-mono">{ev.health.seatUtilizationPct}%</td>
                <td className="py-3.5 px-4 font-mono">
                  {ev.health.confirmedCount}/{ev.capacity}
                </td>
                <td className="py-3.5 px-4 font-mono text-[#86396E]">
                  {ev.health.waitlistedCount}
                </td>
                <td className="py-3.5 px-4 font-mono text-[#C23E73]">
                  {ev.health.attendedCount} ({ev.health.attendancePct}%)
                </td>
                <td className="py-3.5 px-4 font-mono text-[#585C75]">
                  {ev.health.deadlineLabel}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
