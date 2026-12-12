import { Activity, Clock, ShieldAlert, Users } from "lucide-react";
import type { EventHealthReport } from "@/lib/types";
import { EventHealthBadge } from "./status-badge";

export function EventHealthPanel({
  health,
  capacity,
}: {
  health: EventHealthReport;
  capacity: number;
}) {
  return (
    <section className="hairline-card rounded-2xl p-5 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-[#52366F]/10 flex items-center justify-center text-[#52366F]">
            <Activity className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-[#1D356D]">Event Health</h3>
            <p className="text-[11px] text-[#585C75]">Deterministic capacity telemetry</p>
          </div>
        </div>
        <EventHealthBadge status={health.status} />
      </div>

      <p className="text-xs text-[#585C75] leading-relaxed bg-[#F7F6FB] p-3 rounded-xl border border-[#52366F]/10">
        {health.reason}
      </p>

      {/* Seat utilization progress */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs font-semibold">
          <span className="text-[#141D38]">Seat Utilisation</span>
          <span className="font-mono text-[#86396E]">{health.seatUtilizationPct}%</span>
        </div>
        <div className="h-2.5 rounded-full bg-[#52366F]/10 overflow-hidden">
          <div
            className="h-full rounded-full transition-all"
            style={{
              width: `${health.seatUtilizationPct}%`,
              background:
                health.seatUtilizationPct >= 90
                  ? "#C23E73"
                  : health.seatUtilizationPct >= 65
                    ? "#86396E"
                    : "#1D356D",
            }}
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 pt-1">
        <div className="p-3 rounded-xl bg-[#F7F6FB] border border-[#52366F]/10">
          <span className="text-[11px] text-[#585C75] flex items-center gap-1">
            <Users className="w-3 h-3 text-[#1D356D]" /> Confirmed
          </span>
          <p className="text-lg font-bold text-[#1D356D] mt-0.5 font-mono">
            {health.confirmedCount}
            <span className="text-xs font-normal text-[#585C75]">/{capacity}</span>
          </p>
        </div>

        <div className="p-3 rounded-xl bg-[#F7F6FB] border border-[#52366F]/10">
          <span className="text-[11px] text-[#585C75] flex items-center gap-1">
            <ShieldAlert className="w-3 h-3 text-[#C23E73]" /> Remaining
          </span>
          <p className="text-lg font-bold text-[#141D38] mt-0.5 font-mono">
            {health.remainingSeats}
          </p>
        </div>

        <div className="p-3 rounded-xl bg-[#F7F6FB] border border-[#52366F]/10">
          <span className="text-[11px] text-[#585C75] flex items-center gap-1">
            <Clock className="w-3 h-3 text-[#52366F]" /> Closes In
          </span>
          <p className="text-sm font-bold text-[#141D38] mt-1 font-mono">
            {health.deadlineLabel}
          </p>
        </div>

        <div className="p-3 rounded-xl bg-[#F7F6FB] border border-[#52366F]/10">
          <span className="text-[11px] text-[#585C75]">Attendance Pulse</span>
          <p className="text-sm font-bold text-[#86396E] mt-1 font-mono">
            {health.attendedCount} checked in ({health.attendancePct}%)
          </p>
        </div>
      </div>
    </section>
  );
}
