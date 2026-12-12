import { BarChart3, ShieldCheck } from "lucide-react";
import { AdminSettingsForm } from "@/components/admin-settings-form";
import {
  OrganiserCapacityChart,
  RegistrationTrendChart,
} from "@/components/organiser-charts";
import { getCurrentUser } from "@/lib/auth";
import { getAdminOverview } from "@/lib/repository";
import { formatDateTime, formatShortDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminAnalyticsPage() {
  const user = (await getCurrentUser())!;
  const data = await getAdminOverview(user);

  const chartData = data.events.map((ev) => ({
    name: ev.title.length > 16 ? `${ev.title.slice(0, 15)}…` : ev.title,
    confirmed: ev.health.confirmedCount,
    waitlisted: ev.health.waitlistedCount,
    attended: ev.health.attendedCount,
    capacity: ev.capacity,
  }));

  const trendMap = new Map<string, number>();
  for (const r of [...data.registrations].reverse()) {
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
          <BarChart3 className="w-5 h-5 text-[#C23E73]" />
          Platform Analytics, Settings & Audit Logs
        </h1>
        <p className="text-xs text-[#585C75] mt-0.5">
          Real platform-wide registration distribution, operational settings, and immutable
          activity logs.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="hairline-card rounded-2xl p-6 bg-white space-y-3">
          <h2 className="text-base font-extrabold text-[#1D356D]">
            All Events Capacity & Check-Ins
          </h2>
          <OrganiserCapacityChart data={chartData} />
        </div>

        <div className="hairline-card rounded-2xl p-6 bg-white space-y-3">
          <h2 className="text-base font-extrabold text-[#1D356D]">
            Platform Registration Velocity
          </h2>
          <RegistrationTrendChart data={trendData} />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5">
          <AdminSettingsForm settings={data.settings} />
        </div>

        <div className="lg:col-span-7 hairline-card rounded-2xl p-6 bg-white space-y-4">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#86396E]" />
            <h2 className="text-base font-extrabold text-[#1D356D]">
              Audit Trail ({data.auditLogs.length})
            </h2>
          </div>

          <div className="overflow-x-auto max-h-96">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F7F6FB] border-b border-[#52366F]/12 text-[#1D356D]">
                <tr>
                  <th className="py-2.5 px-3 font-bold">Action</th>
                  <th className="py-2.5 px-3 font-bold">Entity</th>
                  <th className="py-2.5 px-3 font-bold">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#52366F]/10">
                {data.auditLogs.map((log) => (
                  <tr key={log.id}>
                    <td className="py-2.5 px-3 font-mono font-bold text-[#1D356D]">
                      {log.action}
                    </td>
                    <td className="py-2.5 px-3 text-[#585C75]">
                      {log.entity_type} ({log.entity_id.slice(0, 10)}…)
                    </td>
                    <td className="py-2.5 px-3 font-mono text-[#585C75] whitespace-nowrap">
                      {formatDateTime(log.created_at)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
