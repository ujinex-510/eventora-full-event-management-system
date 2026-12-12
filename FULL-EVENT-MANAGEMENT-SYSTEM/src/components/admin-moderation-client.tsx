"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, ShieldAlert } from "lucide-react";
import type { EventWithStats, PublicationStatus } from "@/lib/types";
import { formatShortDate } from "@/lib/utils";
import { EventHealthBadge, PublicationStatusBadge } from "./status-badge";

export function AdminModerationClient({ events }: { events: EventWithStats[] }) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const setStatus = async (ev: EventWithStats, status: PublicationStatus) => {
    setBusyId(ev.id);
    setNotice(null);
    try {
      const res = await fetch(`/api/events/${ev.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ publication_status: status }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Moderation failed");
      setNotice(`Updated "${ev.title}" status to ${status}.`);
      router.refresh();
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "Failed to moderate event");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-[#1D356D] inline-flex items-center gap-2">
          <ShieldAlert className="w-5 h-5 text-[#C23E73]" />
          Platform Event Moderation
        </h1>
        <p className="text-xs text-[#585C75] mt-0.5">
          Inspect all events platform-wide. Suspend inappropriate events or restore cleared
          events with audit trail logging.
        </p>
      </div>

      {notice && (
        <div className="p-3.5 rounded-xl bg-[#1D356D]/8 border border-[#1D356D]/20 text-xs font-semibold text-[#1D356D]">
          {notice}
        </div>
      )}

      <div className="space-y-3.5">
        {events.map((ev) => (
          <div
            key={ev.id}
            className="hairline-card rounded-2xl p-5 bg-white flex flex-col lg:flex-row lg:items-center justify-between gap-4"
          >
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 flex-wrap">
                <PublicationStatusBadge status={ev.publication_status} />
                <EventHealthBadge status={ev.health.status} />
                <span className="text-xs font-semibold text-[#86396E]">{ev.category}</span>
              </div>
              <h2 className="text-base font-bold text-[#141D38]">{ev.title}</h2>
              <p className="text-xs text-[#585C75]">
                Organiser: <strong>{ev.organiser?.full_name}</strong> (
                {ev.organiser?.email}) · Starts {formatShortDate(ev.start_at)} ·{" "}
                {ev.health.confirmedCount}/{ev.capacity} confirmed
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {ev.publication_status === "published" && (
                <Link
                  href={`/events/${ev.slug}`}
                  className="px-3.5 py-2 rounded-xl border border-[#52366F]/20 text-xs font-bold text-[#1D356D] hover:bg-[#F7F6FB]"
                >
                  Inspect Page
                </Link>
              )}

              {ev.publication_status !== "suspended" ? (
                <button
                  type="button"
                  disabled={busyId === ev.id}
                  onClick={() => setStatus(ev, "suspended")}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold disabled:opacity-60"
                >
                  <ShieldAlert className="w-3.5 h-3.5" />
                  <span>Suspend Event</span>
                </button>
              ) : (
                <button
                  type="button"
                  disabled={busyId === ev.id}
                  onClick={() => setStatus(ev, "published")}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold disabled:opacity-60"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Restore & Publish</span>
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
