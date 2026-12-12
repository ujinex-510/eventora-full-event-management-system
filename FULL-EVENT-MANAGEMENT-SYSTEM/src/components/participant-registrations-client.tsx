"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Calendar, Loader2, MapPin, Ticket, XCircle } from "lucide-react";
import type { EnrichedRegistration } from "@/lib/types";
import { formatDateTime, formatEventDateRange } from "@/lib/utils";
import { RegistrationStatusBadge } from "./status-badge";

export function ParticipantRegistrationsClient({
  registrations,
}: {
  registrations: EnrichedRegistration[];
}) {
  const router = useRouter();
  const [statusFilter, setStatusFilter] = useState("all");
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const filtered = registrations.filter((r) =>
    statusFilter === "all" ? true : r.status === statusFilter
  );

  const handleCancel = async (id: string) => {
    setCancellingId(id);
    setFeedback(null);
    try {
      const res = await fetch(`/api/registrations/${id}/cancel`, { method: "POST" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Cancellation failed");
      setFeedback(
        json.promoted_registration_id
          ? "Registration cancelled and SmartFlow promoted the next waitlisted participant."
          : "Registration cancelled."
      );
      router.refresh();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : "Failed to cancel");
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#1D356D]">My Registrations</h1>
          <p className="text-xs text-[#585C75] mt-0.5">
            Track live seat status, waitlist position, and cancel when plans change.
          </p>
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3.5 py-2 rounded-xl border border-[#52366F]/20 bg-white text-xs font-semibold text-[#1D356D]"
        >
          <option value="all">All Statuses ({registrations.length})</option>
          <option value="confirmed">Confirmed</option>
          <option value="waitlisted">Waitlisted</option>
          <option value="pending">Pending Approval</option>
          <option value="attended">Attended</option>
          <option value="cancelled">Cancelled</option>
          <option value="rejected">Rejected</option>
        </select>
      </div>

      {feedback && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800">
          {feedback}
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="hairline-card rounded-2xl p-10 bg-white text-center space-y-3">
          <p className="text-sm font-bold text-[#1D356D]">No registrations match this filter</p>
          <Link
            href="/events"
            className="inline-block px-4 py-2 rounded-xl bg-[#C23E73] text-white text-xs font-bold"
          >
            Explore Events
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((reg) => {
            const canCancel = ["pending", "confirmed", "waitlisted"].includes(reg.status);
            return (
              <div
                key={reg.id}
                className="hairline-card rounded-2xl p-5 bg-white flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <RegistrationStatusBadge status={reg.status} />
                    <span className="text-xs font-semibold text-[#86396E]">
                      {reg.event?.category}
                    </span>
                    <span className="text-[11px] font-mono text-[#585C75]">
                      Registered {formatDateTime(reg.registered_at)}
                    </span>
                  </div>

                  <h2 className="text-lg font-bold text-[#141D38]">
                    {reg.event ? (
                      <Link
                        href={`/events/${reg.event.slug}`}
                        className="hover:text-[#C23E73]"
                      >
                        {reg.event.title}
                      </Link>
                    ) : (
                      "Event"
                    )}
                  </h2>

                  {reg.event && (
                    <div className="flex flex-wrap items-center gap-4 text-xs text-[#585C75]">
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-[#86396E]" />
                        {formatEventDateRange(reg.event.start_at, reg.event.end_at)}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-[#86396E]" />
                        {reg.event.venue}
                      </span>
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  {reg.ticket && ["confirmed", "attended"].includes(reg.status) && (
                    <Link
                      href="/dashboard/tickets"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#1D356D] text-white text-xs font-bold hover:bg-[#52366F]"
                    >
                      <Ticket className="w-3.5 h-3.5 text-[#F4A8C7]" />
                      <span className="font-mono">{reg.ticket.unique_ticket_code}</span>
                    </Link>
                  )}

                  {canCancel && (
                    <button
                      type="button"
                      disabled={cancellingId === reg.id}
                      onClick={() => handleCancel(reg.id)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-rose-200 text-rose-700 hover:bg-rose-50 text-xs font-bold disabled:opacity-60"
                    >
                      {cancellingId === reg.id ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <XCircle className="w-3.5 h-3.5" />
                      )}
                      <span>Cancel</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
