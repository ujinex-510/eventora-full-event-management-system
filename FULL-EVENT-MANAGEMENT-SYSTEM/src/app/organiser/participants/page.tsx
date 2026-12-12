import { Users } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { listOrganiserRegistrations } from "@/lib/repository";

export const dynamic = "force-dynamic";

export default async function OrganiserParticipantsDirectoryPage() {
  const user = (await getCurrentUser())!;
  const registrations = await listOrganiserRegistrations(user);

  const directory = new Map<
    string,
    {
      id: string;
      name: string;
      email: string;
      organization: string;
      eventsCount: number;
      attendedCount: number;
      confirmedCount: number;
    }
  >();

  for (const r of registrations) {
    if (!r.participant) continue;
    const prev = directory.get(r.participant.id) ?? {
      id: r.participant.id,
      name: r.participant.full_name,
      email: r.participant.email,
      organization: r.organization || r.participant.organization || "—",
      eventsCount: 0,
      attendedCount: 0,
      confirmedCount: 0,
    };
    prev.eventsCount += 1;
    if (r.status === "attended") prev.attendedCount += 1;
    if (r.status === "confirmed" || r.status === "attended") prev.confirmedCount += 1;
    directory.set(r.participant.id, prev);
  }

  const rows = Array.from(directory.values());

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#1D356D] inline-flex items-center gap-2">
            <Users className="w-5 h-5 text-[#86396E]" />
            Participant Directory
          </h1>
          <p className="text-xs text-[#585C75] mt-0.5">
            Unique participants registered across your events—scoped strictly to your
            organiser ownership.
          </p>
        </div>
        <span className="px-3 py-1.5 rounded-xl bg-[#1D356D]/8 text-[#1D356D] text-xs font-bold self-start">
          {rows.length} Unique Participants
        </span>
      </div>

      <div className="hairline-card rounded-2xl bg-white overflow-x-auto">
        {rows.length === 0 ? (
          <div className="p-10 text-center text-xs text-[#585C75]">
            No participants registered to your events yet.
          </div>
        ) : (
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F7F6FB] border-b border-[#52366F]/12 text-[#1D356D]">
              <tr>
                <th className="py-3.5 px-4 font-bold">Participant</th>
                <th className="py-3.5 px-4 font-bold">Email</th>
                <th className="py-3.5 px-4 font-bold">Organization</th>
                <th className="py-3.5 px-4 font-bold">Total Registrations</th>
                <th className="py-3.5 px-4 font-bold">Confirmed</th>
                <th className="py-3.5 px-4 font-bold">Attended</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#52366F]/10">
              {rows.map((p) => (
                <tr key={p.id} className="hover:bg-[#F7F6FB]/70">
                  <td className="py-3.5 px-4 font-bold text-[#141D38]">{p.name}</td>
                  <td className="py-3.5 px-4 text-[#585C75]">{p.email}</td>
                  <td className="py-3.5 px-4 text-[#585C75]">{p.organization}</td>
                  <td className="py-3.5 px-4 font-mono font-bold text-[#1D356D]">
                    {p.eventsCount}
                  </td>
                  <td className="py-3.5 px-4 font-mono text-emerald-700 font-bold">
                    {p.confirmedCount}
                  </td>
                  <td className="py-3.5 px-4 font-mono text-[#C23E73] font-bold">
                    {p.attendedCount}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
