import Link from "next/link";
import { History } from "lucide-react";
import { RegistrationStatusBadge } from "@/components/status-badge";
import { getCurrentUser } from "@/lib/auth";
import { listParticipantRegistrations } from "@/lib/repository";
import { formatDateTime, formatEventDateRange } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function RegistrationHistoryPage() {
  const user = (await getCurrentUser())!;
  const registrations = await listParticipantRegistrations(user.id);
  const attendedCount = registrations.filter((r) => r.status === "attended").length;
  const cancelledCount = registrations.filter((r) => r.status === "cancelled").length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#1D356D] inline-flex items-center gap-2">
            <History className="w-5 h-5 text-[#86396E]" />
            Participation History
          </h1>
          <p className="text-xs text-[#585C75] mt-0.5">
            Complete audit record of every event you registered for, attended, or cancelled.
          </p>
        </div>

        <div className="flex items-center gap-3 text-xs font-bold">
          <span className="px-3 py-1.5 rounded-xl bg-[#1D356D]/10 text-[#1D356D]">
            {attendedCount} Attended
          </span>
          <span className="px-3 py-1.5 rounded-xl bg-slate-100 text-slate-600">
            {cancelledCount} Cancelled
          </span>
        </div>
      </div>

      {registrations.length === 0 ? (
        <div className="hairline-card rounded-2xl p-10 bg-white text-center text-sm text-[#585C75]">
          No participation records yet.
        </div>
      ) : (
        <div className="hairline-card rounded-2xl bg-white overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F7F6FB] border-b border-[#52366F]/12 text-[#1D356D]">
              <tr>
                <th className="py-3.5 px-4 font-bold">Event</th>
                <th className="py-3.5 px-4 font-bold">Schedule</th>
                <th className="py-3.5 px-4 font-bold">Registered</th>
                <th className="py-3.5 px-4 font-bold">Status</th>
                <th className="py-3.5 px-4 font-bold">Ticket Code</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#52366F]/10">
              {registrations.map((r) => (
                <tr key={r.id} className="hover:bg-[#F7F6FB]/70">
                  <td className="py-3.5 px-4 font-bold text-[#141D38]">
                    {r.event ? (
                      <Link
                        href={`/events/${r.event.slug}`}
                        className="hover:text-[#C23E73]"
                      >
                        {r.event.title}
                      </Link>
                    ) : (
                      "Event"
                    )}
                  </td>
                  <td className="py-3.5 px-4 text-[#585C75]">
                    {r.event ? formatEventDateRange(r.event.start_at, r.event.end_at) : "—"}
                  </td>
                  <td className="py-3.5 px-4 font-mono text-[#585C75]">
                    {formatDateTime(r.registered_at)}
                  </td>
                  <td className="py-3.5 px-4">
                    <RegistrationStatusBadge status={r.status} />
                  </td>
                  <td className="py-3.5 px-4 font-mono text-[#1D356D]">
                    {r.ticket?.unique_ticket_code ?? "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
