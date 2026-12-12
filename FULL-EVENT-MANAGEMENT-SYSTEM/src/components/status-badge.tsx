import { cn } from "@/lib/utils";
import type { EventHealthState, PublicationStatus, RegistrationStatus } from "@/lib/types";

const REG_STYLES: Record<RegistrationStatus, string> = {
  confirmed: "bg-emerald-50 text-emerald-700 border-emerald-200",
  attended: "bg-[#1D356D]/10 text-[#1D356D] border-[#1D356D]/25",
  waitlisted: "bg-[#86396E]/10 text-[#86396E] border-[#86396E]/25",
  pending: "bg-amber-50 text-amber-800 border-amber-200",
  rejected: "bg-rose-50 text-rose-700 border-rose-200",
  cancelled: "bg-slate-100 text-slate-600 border-slate-200",
};

const PUB_STYLES: Record<PublicationStatus, string> = {
  published: "bg-emerald-50 text-emerald-700 border-emerald-200",
  draft: "bg-slate-100 text-slate-700 border-slate-200",
  unpublished: "bg-amber-50 text-amber-800 border-amber-200",
  suspended: "bg-rose-50 text-rose-700 border-rose-200",
};

const HEALTH_STYLES: Record<EventHealthState, string> = {
  Healthy: "bg-emerald-50 text-emerald-700 border-emerald-200",
  "Filling Fast": "bg-[#C23E73]/12 text-[#C23E73] border-[#C23E73]/30",
  "Fully Booked": "bg-[#52366F]/12 text-[#52366F] border-[#52366F]/30",
  "Registration Closed": "bg-slate-100 text-slate-600 border-slate-200",
};

export function RegistrationStatusBadge({ status }: { status: RegistrationStatus }) {
  return (
    <span
      className={cn(
        "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border capitalize",
        REG_STYLES[status]
      )}
    >
      {status}
    </span>
  );
}

export function PublicationStatusBadge({ status }: { status: PublicationStatus }) {
  return (
    <span
      className={cn(
        "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border capitalize",
        PUB_STYLES[status]
      )}
    >
      {status}
    </span>
  );
}

export function EventHealthBadge({ status }: { status: EventHealthState }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border",
        HEALTH_STYLES[status]
      )}
    >
      <span
        className={cn(
          "w-1.5 h-1.5 rounded-full",
          status === "Healthy"
            ? "bg-emerald-600"
            : status === "Filling Fast"
              ? "bg-[#C23E73]"
              : status === "Fully Booked"
                ? "bg-[#52366F]"
                : "bg-slate-500"
        )}
      />
      {status}
    </span>
  );
}
