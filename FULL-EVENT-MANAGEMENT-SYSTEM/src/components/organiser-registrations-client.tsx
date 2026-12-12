"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  Download,
  Eye,
  Loader2,
  Search,
  X,
  XCircle,
} from "lucide-react";
import type { EnrichedRegistration, EventWithStats } from "@/lib/types";
import { formatDateTime } from "@/lib/utils";
import { RegistrationStatusBadge } from "./status-badge";

export function OrganiserRegistrationsClient({
  registrations,
  events,
  initialEventId = "all",
}: {
  registrations: EnrichedRegistration[];
  events: EventWithStats[];
  initialEventId?: string;
}) {
  const router = useRouter();
  const [eventId, setEventId] = useState(initialEventId);
  const [statusFilter, setStatusFilter] = useState("all");
  const [q, setQ] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [selected, setSelected] = useState<EnrichedRegistration | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const filtered = registrations.filter((r) => {
    if (eventId !== "all" && r.event_id !== eventId) return false;
    if (statusFilter !== "all" && r.status !== statusFilter) return false;
    if (q.trim()) {
      const needle = q.trim().toLowerCase();
      const hay = [
        r.participant?.full_name,
        r.participant?.email,
        r.event?.title,
        r.ticket?.unique_ticket_code,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      if (!hay.includes(needle)) return false;
    }
    return true;
  });

  const handleReview = async (id: string, decision: "approve" | "reject") => {
    setBusyId(id);
    setFeedback(null);
    try {
      const res = await fetch(`/api/registrations/${id}/review`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ decision }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Review failed");
      setFeedback({
        type: "success",
        text: `Registration ${decision === "approve" ? `updated to ${json.status}` : "rejected"}.`,
      });
      router.refresh();
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Action failed",
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleCancel = async (id: string) => {
    setBusyId(id);
    setFeedback(null);
    try {
      const res = await fetch(`/api/registrations/${id}/cancel`, { method: "POST" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Cancel failed");
      setFeedback({
        type: "success",
        text: json.promoted_registration_id
          ? "Registration cancelled and waitlisted participant auto-promoted!"
          : "Registration cancelled.",
      });
      router.refresh();
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Cancellation failed",
      });
    } finally {
      setBusyId(null);
    }
  };

  const exportUrl = `/api/registrations/export?eventId=${encodeURIComponent(
    eventId
  )}&status=${encodeURIComponent(statusFilter)}&q=${encodeURIComponent(q)}`;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#1D356D]">
            Registrations Management
          </h1>
          <p className="text-xs text-[#585C75] mt-0.5">
            Review applications, monitor waitlists, and export filtered participant rosters.
          </p>
        </div>

        <a
          href={exportUrl}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1D356D] hover:bg-[#52366F] text-white text-xs font-bold self-start transition-colors"
        >
          <Download className="w-4 h-4 text-[#F4A8C7]" />
          <span>Export Filtered CSV ({filtered.length})</span>
        </a>
      </div>

      {feedback && (
        <div
          className={`p-3.5 rounded-xl text-xs font-semibold border ${
            feedback.type === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-rose-50 border-rose-200 text-rose-700"
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Search & Filter Bar */}
      <div className="hairline-card rounded-2xl p-4 bg-white grid grid-cols-1 md:grid-cols-12 gap-3">
        <div className="md:col-span-5 relative">
          <Search className="w-4 h-4 text-[#585C75] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search by participant name, email, or ticket ID..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#52366F]/20 bg-[#F7F6FB] text-xs"
          />
        </div>

        <div className="md:col-span-4">
          <select
            value={eventId}
            onChange={(e) => setEventId(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-[#52366F]/20 bg-[#F7F6FB] text-xs"
          >
            <option value="all">All Owned Events ({events.length})</option>
            {events.map((ev) => (
              <option key={ev.id} value={ev.id}>
                {ev.title}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-3">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-[#52366F]/20 bg-[#F7F6FB] text-xs"
          >
            <option value="all">All Statuses</option>
            <option value="pending">Pending Approval</option>
            <option value="confirmed">Confirmed</option>
            <option value="waitlisted">Waitlisted</option>
            <option value="attended">Attended</option>
            <option value="rejected">Rejected</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>
      </div>

      {/* Participant Table */}
      <div className="hairline-card rounded-2xl bg-white overflow-x-auto">
        {filtered.length === 0 ? (
          <div className="p-10 text-center text-xs text-[#585C75]">
            No registrations match the current filters.
          </div>
        ) : (
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F7F6FB] border-b border-[#52366F]/12 text-[#1D356D]">
              <tr>
                <th className="py-3.5 px-4 font-bold">Participant</th>
                <th className="py-3.5 px-4 font-bold">Email</th>
                <th className="py-3.5 px-4 font-bold">Event</th>
                <th className="py-3.5 px-4 font-bold">Registered</th>
                <th className="py-3.5 px-4 font-bold">Status</th>
                <th className="py-3.5 px-4 font-bold">Ticket ID</th>
                <th className="py-3.5 px-4 font-bold">Attendance</th>
                <th className="py-3.5 px-4 font-bold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#52366F]/10">
              {filtered.map((reg) => {
                const isBusy = busyId === reg.id;
                return (
                  <tr key={reg.id} className="hover:bg-[#F7F6FB]/70">
                    <td className="py-3.5 px-4 font-bold text-[#141D38]">
                      {reg.participant?.full_name ?? "Participant"}
                    </td>
                    <td className="py-3.5 px-4 text-[#585C75]">
                      {reg.participant?.email ?? "—"}
                    </td>
                    <td className="py-3.5 px-4 text-[#141D38] max-w-[180px] truncate">
                      {reg.event?.title ?? "—"}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-[#585C75] whitespace-nowrap">
                      {formatDateTime(reg.registered_at)}
                    </td>
                    <td className="py-3.5 px-4">
                      <RegistrationStatusBadge status={reg.status} />
                    </td>
                    <td className="py-3.5 px-4 font-mono text-[#1D356D] whitespace-nowrap">
                      {reg.ticket?.unique_ticket_code ?? "—"}
                    </td>
                    <td className="py-3.5 px-4">
                      {reg.checkIn ? (
                        <span className="text-emerald-700 font-semibold">Checked In</span>
                      ) : (
                        <span className="text-[#585C75]">Pending</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setSelected(reg)}
                          className="p-1.5 rounded-lg border border-[#52366F]/15 text-[#1D356D] hover:bg-white"
                          title="View participant details"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>

                        {reg.status === "pending" && (
                          <>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleReview(reg.id, "approve")}
                              className="p-1.5 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-50"
                              title="Approve registration"
                            >
                              {isBusy ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <Check className="w-3.5 h-3.5" />
                              )}
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleReview(reg.id, "reject")}
                              className="p-1.5 rounded-lg bg-rose-600 text-white hover:bg-rose-700 disabled:opacity-50"
                              title="Reject registration"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}

                        {["confirmed", "waitlisted", "pending"].includes(reg.status) && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleCancel(reg.id)}
                            className="p-1.5 rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50 disabled:opacity-50"
                            title="Cancel registration"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Participant Details Drawer/Modal */}
      {selected && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="max-w-md w-full hairline-card rounded-3xl bg-white p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-[#1D356D]">
                Participant Record
              </h3>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="p-1.5 rounded-lg border border-[#52366F]/15"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-2.5 text-xs">
              <p>
                <strong className="text-[#1D356D]">Name:</strong>{" "}
                {selected.participant?.full_name}
              </p>
              <p>
                <strong className="text-[#1D356D]">Email:</strong>{" "}
                {selected.participant?.email}
              </p>
              <p>
                <strong className="text-[#1D356D]">Organization:</strong>{" "}
                {selected.organization || selected.participant?.organization || "—"}
              </p>
              <p>
                <strong className="text-[#1D356D]">Phone:</strong> {selected.phone || "—"}
              </p>
              <p>
                <strong className="text-[#1D356D]">Event:</strong> {selected.event?.title}
              </p>
              <p>
                <strong className="text-[#1D356D]">Ticket Code:</strong>{" "}
                <span className="font-mono">
                  {selected.ticket?.unique_ticket_code ?? "Not issued"}
                </span>
              </p>
              <div className="p-3 rounded-xl bg-[#F7F6FB] border border-[#52366F]/10">
                <strong className="text-[#1D356D] block mb-1">Registration Notes</strong>
                <p className="text-[#585C75]">{selected.notes || "No notes provided."}</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
