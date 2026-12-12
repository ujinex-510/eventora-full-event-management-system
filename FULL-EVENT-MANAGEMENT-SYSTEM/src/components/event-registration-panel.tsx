"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Loader2,
  Ticket,
  XCircle,
} from "lucide-react";
import type {
  EventWithStats,
  Profile,
  RegistrationRecord,
  TicketRecord,
} from "@/lib/types";
import { QrSmartPassCard } from "./qr-smartpass-card";
import { RegistrationStatusBadge } from "./status-badge";

interface EventRegistrationPanelProps {
  event: EventWithStats;
  user: Profile | null;
  existingRegistration: RegistrationRecord | null;
  existingTicket: TicketRecord | null;
}

export function EventRegistrationPanel({
  event,
  user,
  existingRegistration,
  existingTicket,
}: EventRegistrationPanelProps) {
  const router = useRouter();
  const [showForm, setShowForm] = useState(false);
  const [organization, setOrganization] = useState(user?.organization ?? "");
  const [phone, setPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const isActiveReg =
    existingRegistration &&
    !["cancelled", "rejected"].includes(existingRegistration.status);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/registrations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          event_id: event.id,
          organization,
          phone,
          notes,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Registration failed");
      setShowForm(false);
      setFeedback({
        type: "success",
        text:
          json.status === "confirmed"
            ? `Confirmed! Your QR SmartPass (${json.ticket_code}) has been issued.`
            : json.status === "waitlisted"
              ? "Event is at capacity. You are now on the SmartFlow priority waitlist."
              : "Registration submitted and awaiting organiser approval.",
      });
      router.refresh();
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Could not complete registration",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancel = async () => {
    if (!existingRegistration) return;
    setCancelling(true);
    setFeedback(null);
    try {
      const res = await fetch(
        `/api/registrations/${existingRegistration.id}/cancel`,
        { method: "POST" }
      );
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Cancellation failed");
      setFeedback({
        type: "success",
        text: json.promoted_registration_id
          ? "Registration cancelled. SmartFlow automatically promoted the next waitlisted participant."
          : "Your registration has been cancelled.",
      });
      router.refresh();
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to cancel registration",
      });
    } finally {
      setCancelling(false);
    }
  };

  return (
    <div className="hairline-card rounded-2xl p-6 bg-white space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#86396E]">
            EVENTORA SmartFlow
          </span>
          <h3 className="text-lg font-extrabold text-[#1D356D]">
            Registration & SmartPass
          </h3>
        </div>
        {existingRegistration && (
          <RegistrationStatusBadge status={existingRegistration.status} />
        )}
      </div>

      {feedback && (
        <div
          className={`p-3.5 rounded-xl text-xs font-medium flex items-start gap-2.5 border ${
            feedback.type === "success"
              ? "bg-emerald-50 text-emerald-800 border-emerald-200"
              : "bg-rose-50 text-rose-800 border-rose-200"
          }`}
        >
          {feedback.type === "success" ? (
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
          ) : (
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {!user ? (
        <div className="space-y-3 p-4 rounded-xl bg-[#F7F6FB] border border-[#52366F]/12">
          <p className="text-sm font-semibold text-[#1D356D]">
            Sign in to reserve your seat
          </p>
          <p className="text-xs text-[#585C75]">
            Registration requires a verified EVENTORA account so SmartFlow can prevent
            duplicate bookings and issue your personal QR SmartPass.
          </p>
          <div className="flex flex-wrap gap-2.5 pt-1">
            <Link
              href={`/login?redirect=${encodeURIComponent(`/events/${event.slug}`)}`}
              className="px-4 py-2.5 rounded-xl bg-[#C23E73] hover:bg-[#86396E] text-white text-xs font-bold transition-colors"
            >
              Sign In to Register
            </Link>
            <Link
              href="/register"
              className="px-4 py-2.5 rounded-xl border border-[#52366F]/25 text-[#1D356D] text-xs font-bold hover:bg-white transition-colors"
            >
              Create Account
            </Link>
          </div>
        </div>
      ) : isActiveReg ? (
        <div className="space-y-4">
          <div className="p-4 rounded-xl bg-[#F7F6FB] border border-[#52366F]/12 text-xs space-y-1.5">
            <p className="font-bold text-[#1D356D]">
              You are registered as {user.full_name}
            </p>
            <p className="text-[#585C75]">
              {existingRegistration.status === "confirmed" &&
                "Your seat is confirmed. Present the QR SmartPass below at event check-in."}
              {existingRegistration.status === "waitlisted" &&
                "You are on the priority SmartFlow waitlist. If a confirmed participant cancels, you will be automatically promoted."}
              {existingRegistration.status === "pending" &&
                "Your application is awaiting organiser approval. Your pass will activate once approved."}
              {existingRegistration.status === "attended" &&
                "Attendance verified! Thank you for joining this event."}
            </p>
          </div>

          {existingTicket &&
            ["confirmed", "attended"].includes(existingRegistration.status) && (
              <QrSmartPassCard
                eventTitle={event.title}
                eventDateStart={event.start_at}
                eventDateEnd={event.end_at}
                venue={event.venue}
                participantName={user.full_name}
                ticketCode={existingTicket.unique_ticket_code}
                registrationStatus={existingRegistration.status}
                ticketStatus={existingTicket.status}
              />
            )}

          {existingRegistration.status !== "attended" && (
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <Link
                href="/dashboard/registrations"
                className="text-xs font-bold text-[#1D356D] hover:text-[#C23E73]"
              >
                Manage in My Registrations →
              </Link>
              <button
                type="button"
                disabled={cancelling}
                onClick={handleCancel}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-rose-300 text-rose-700 hover:bg-rose-50 text-xs font-bold transition-colors disabled:opacity-60"
              >
                {cancelling ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <XCircle className="w-3.5 h-3.5" />
                )}
                <span>Cancel Registration</span>
              </button>
            </div>
          )}
        </div>
      ) : !event.health.isRegistrationOpen ? (
        <div className="p-4 rounded-xl bg-slate-100 border border-slate-200 text-xs text-slate-700 flex items-start gap-2.5">
          <Clock className="w-4 h-4 shrink-0 mt-0.5 text-slate-500" />
          <div>
            <p className="font-bold">Registration Unavailable</p>
            <p className="mt-0.5">{event.health.reason}</p>
          </div>
        </div>
      ) : !showForm ? (
        <div className="space-y-3">
          <p className="text-xs text-[#585C75]">
            {event.approval_required
              ? "This event requires organiser approval prior to seat confirmation."
              : event.health.remainingSeats > 0
                ? `${event.health.remainingSeats} seat${event.health.remainingSeats === 1 ? "" : "s"} remaining. Confirmation & QR SmartPass issuance are immediate.`
                : "Event capacity is reached. Registering now places you in the SmartFlow priority waitlist."}
          </p>
          <button
            type="button"
            onClick={() => setShowForm(true)}
            className="w-full py-3 px-5 rounded-xl bg-[#C23E73] hover:bg-[#86396E] text-white font-bold text-sm transition-colors inline-flex items-center justify-center gap-2 shadow-sm"
          >
            <Ticket className="w-4 h-4" />
            <span>
              {event.health.remainingSeats === 0 && event.waitlist_enabled
                ? "Join Priority Waitlist"
                : event.approval_required
                  ? "Apply for Registration"
                  : "Register & Claim SmartPass"}
            </span>
          </button>
        </div>
      ) : (
        <form onSubmit={handleRegister} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#1D356D] mb-1">
              College / Organization
            </label>
            <input
              type="text"
              value={organization}
              onChange={(e) => setOrganization(e.target.value)}
              placeholder="e.g. National Institute of Technology"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#52366F]/20 bg-[#F7F6FB] text-sm focus:outline-none focus:ring-2 focus:ring-[#C23E73]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#1D356D] mb-1">
              Contact Phone (Optional)
            </label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 98000 00000"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#52366F]/20 bg-[#F7F6FB] text-sm focus:outline-none focus:ring-2 focus:ring-[#C23E73]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#1D356D] mb-1">
              Participant Notes / Track Interest
            </label>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Share team details, portfolio link, or dietary/accessibility notes..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#52366F]/20 bg-[#F7F6FB] text-sm focus:outline-none focus:ring-2 focus:ring-[#C23E73]"
            />
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 py-2.5 px-4 rounded-xl bg-[#C23E73] hover:bg-[#86396E] text-white text-sm font-bold transition-colors disabled:opacity-60 inline-flex items-center justify-center gap-2"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>Confirm Registration</span>
            </button>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-4 py-2.5 rounded-xl border border-[#52366F]/20 text-xs font-bold text-[#585C75]"
            >
              Cancel
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
