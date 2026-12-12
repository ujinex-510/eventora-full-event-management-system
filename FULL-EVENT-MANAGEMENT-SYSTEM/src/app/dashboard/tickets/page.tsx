import Link from "next/link";
import { Ticket } from "lucide-react";
import { QrSmartPassCard } from "@/components/qr-smartpass-card";
import { getCurrentUser } from "@/lib/auth";
import { listParticipantRegistrations } from "@/lib/repository";

export const dynamic = "force-dynamic";

export default async function MyTicketsPage() {
  const user = (await getCurrentUser())!;
  const registrations = await listParticipantRegistrations(user.id);
  const passes = registrations.filter(
    (r) => r.event && r.ticket && ["confirmed", "attended"].includes(r.status)
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#1D356D]">
            My QR SmartPass Wallet
          </h1>
          <p className="text-xs text-[#585C75] mt-0.5">
            Each QR code carries only an unguessable opaque pass identifier—never personal
            PII.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#1D356D]/8 text-[#1D356D] text-xs font-bold self-start">
          <Ticket className="w-4 h-4 text-[#C23E73]" />
          {passes.length} Active / Verified Pass{passes.length === 1 ? "" : "es"}
        </span>
      </div>

      {passes.length === 0 ? (
        <div className="hairline-card rounded-2xl p-10 bg-white text-center space-y-3">
          <p className="text-sm font-bold text-[#1D356D]">No active QR SmartPasses yet</p>
          <p className="text-xs text-[#585C75]">
            Confirm a registration on an upcoming event to generate your pass.
          </p>
          <Link
            href="/events"
            className="inline-block px-5 py-2.5 rounded-xl bg-[#C23E73] text-white text-xs font-bold"
          >
            Explore Events
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {passes.map((reg) => (
            <QrSmartPassCard
              key={reg.ticket!.id}
              eventTitle={reg.event!.title}
              eventDateStart={reg.event!.start_at}
              eventDateEnd={reg.event!.end_at}
              venue={reg.event!.venue}
              participantName={user.full_name}
              ticketCode={reg.ticket!.unique_ticket_code}
              registrationStatus={reg.status}
              ticketStatus={reg.ticket!.status}
            />
          ))}
        </div>
      )}
    </div>
  );
}
