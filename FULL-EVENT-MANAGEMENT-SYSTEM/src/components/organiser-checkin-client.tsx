"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Activity,
  AlertOctagon,
  CheckCircle2,
  Loader2,
  QrCode,
  ShieldCheck,
} from "lucide-react";
import type { EnrichedRegistration } from "@/lib/types";
import { formatDateTime } from "@/lib/utils";
import { RegistrationStatusBadge } from "./status-badge";

export function OrganiserCheckInClient({
  registrations,
}: {
  registrations: EnrichedRegistration[];
}) {
  const router = useRouter();
  const [ticketCode, setTicketCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{
    ok: boolean;
    message: string;
    detail?: string;
  } | null>(null);

  const confirmedCount = registrations.filter((r) =>
    ["confirmed", "attended"].includes(r.status)
  ).length;
  const checkedInCount = registrations.filter((r) => r.status === "attended").length;
  const pendingCheckIn = registrations.filter((r) => r.status === "confirmed").length;
  const waitlistedCount = registrations.filter((r) => r.status === "waitlisted").length;
  const attendancePct =
    confirmedCount > 0 ? Math.round((checkedInCount / confirmedCount) * 100) : 0;

  const verifyCode = async (codeToVerify: string) => {
    setLoading(true);
    setResult(null);
    try {
      const res = await fetch("/api/check-in", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ticket_code: codeToVerify }),
      });
      const json = await res.json();
      if (!res.ok) {
        setResult({
          ok: false,
          message: json.error ?? "Check-in verification rejected",
        });
        return;
      }
      setResult({
        ok: true,
        message: `Checked in ${json.result.participant_name || "Participant"}!`,
        detail: `${json.result.event_title} · Pass ${codeToVerify.toUpperCase()}`,
      });
      setTicketCode("");
      router.refresh();
    } catch (err) {
      setResult({
        ok: false,
        message: err instanceof Error ? err.message : "Network error",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ticketCode.trim()) return;
    await verifyCode(ticketCode);
  };

  const passHolders = registrations.filter((r) => r.ticket);

  return (
    <div className="space-y-8">
      <div>
        <span className="text-xs font-bold uppercase tracking-[0.16em] text-[#C23E73]">
          SmartFlow · Live Attendance Pulse
        </span>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#1D356D] mt-0.5">
          QR SmartPass Check-In Terminal
        </h1>
        <p className="text-xs text-[#585C75] mt-1">
          Verify opaque ticket codes with server-enforced protection against duplicate
          check-ins, cancelled tickets, invalid codes, and unauthorised events.
        </p>
      </div>

      {/* Live Attendance Pulse Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {[
          { label: "Total Confirmed", value: confirmedCount, accent: "text-[#1D356D]" },
          { label: "Checked In", value: checkedInCount, accent: "text-emerald-700" },
          { label: "Pending Entry", value: pendingCheckIn, accent: "text-[#52366F]" },
          { label: "Waitlisted", value: waitlistedCount, accent: "text-[#86396E]" },
          { label: "Attendance Rate", value: `${attendancePct}%`, accent: "text-[#C23E73]" },
        ].map((m) => (
          <div key={m.label} className="hairline-card rounded-2xl p-4 bg-white">
            <p className="text-[11px] font-semibold text-[#585C75]">{m.label}</p>
            <p className={`text-2xl font-extrabold font-mono mt-1 ${m.accent}`}>
              {m.value}
            </p>
          </div>
        ))}
      </div>

      {/* Verification Terminal */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-6 vignette-canvas rounded-3xl p-6 sm:p-8 text-white space-y-5">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#F4A8C7]">
              <QrCode className="w-4 h-4" />
              Ticket Verification
            </span>
            <Activity className="w-4 h-4 text-[#F4A8C7]" />
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-white/85 mb-1.5">
                Scan or Paste QR SmartPass Code
              </label>
              <input
                type="text"
                value={ticketCode}
                onChange={(e) => setTicketCode(e.target.value)}
                placeholder="EVT-XXXX-XXXX-XXXX-XXXX"
                className="w-full px-4 py-3 rounded-xl bg-white/12 border border-white/25 text-white placeholder:text-white/45 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-[#C23E73]"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl bg-[#C23E73] hover:bg-[#a93362] text-white font-bold text-sm transition-colors inline-flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <ShieldCheck className="w-4 h-4" />
              )}
              <span>Verify & Check In Participant</span>
            </button>
          </form>

          {result && (
            <div
              className={`p-4 rounded-2xl border flex items-start gap-3 text-xs ${
                result.ok
                  ? "bg-emerald-500/20 border-emerald-300/40 text-emerald-100"
                  : "bg-rose-500/25 border-rose-300/40 text-rose-100"
              }`}
            >
              {result.ok ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-300 shrink-0" />
              ) : (
                <AlertOctagon className="w-5 h-5 text-rose-300 shrink-0" />
              )}
              <div>
                <p className="font-bold text-sm">{result.message}</p>
                {result.detail && <p className="mt-0.5 text-white/85">{result.detail}</p>}
              </div>
            </div>
          )}
        </div>

        {/* Live Gate Roster for Quick Verification Testing */}
        <div className="lg:col-span-6 hairline-card rounded-3xl p-6 bg-white space-y-4">
          <div>
            <h2 className="text-base font-extrabold text-[#1D356D]">
              Active Passes on Your Events
            </h2>
            <p className="text-xs text-[#585C75]">
              Click any pass code to test instant verification or duplicate check-in
              prevention.
            </p>
          </div>

          <div className="space-y-2.5 max-h-96 overflow-y-auto pr-1">
            {passHolders.length === 0 ? (
              <p className="text-xs text-[#585C75]">No issued SmartPasses yet.</p>
            ) : (
              passHolders.map((r) => (
                <div
                  key={r.id}
                  className="p-3.5 rounded-xl bg-[#F7F6FB] border border-[#52366F]/10 flex items-center justify-between gap-3 text-xs"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-[#141D38] truncate">
                        {r.participant?.full_name}
                      </span>
                      <RegistrationStatusBadge status={r.status} />
                    </div>
                    <p className="text-[11px] text-[#585C75] truncate mt-0.5">
                      {r.event?.title}
                    </p>
                    {r.checkIn && (
                      <p className="text-[10px] font-mono text-emerald-700 mt-0.5">
                        Checked in {formatDateTime(r.checkIn.checked_in_at)}
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setTicketCode(r.ticket!.unique_ticket_code);
                      verifyCode(r.ticket!.unique_ticket_code);
                    }}
                    className="px-3 py-1.5 rounded-lg bg-white border border-[#52366F]/20 hover:border-[#C23E73] font-mono text-[11px] font-bold text-[#1D356D] shrink-0"
                  >
                    {r.ticket!.unique_ticket_code}
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
