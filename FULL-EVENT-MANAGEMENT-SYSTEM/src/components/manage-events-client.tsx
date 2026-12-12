"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CalendarPlus, Edit3, ExternalLink, Globe, Lock } from "lucide-react";
import type { EventWithStats, PublicationStatus } from "@/lib/types";
import { formatEventDateRange } from "@/lib/utils";
import { EventHealthBadge, PublicationStatusBadge } from "./status-badge";

export function ManageEventsClient({ events }: { events: EventWithStats[] }) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const toggleStatus = async (ev: EventWithStats) => {
    const next: PublicationStatus =
      ev.publication_status === "published" ? "unpublished" : "published";
    setBusyId(ev.id);
    setError(null);
    try {
      const res = await fetch(`/api/events/${ev.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ publication_status: next }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Status change failed");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update status");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#1D356D]">Manage Events</h1>
          <p className="text-xs text-[#585C75] mt-0.5">
            Scoped strictly to events you own. Publish drafts, edit details, or inspect
            registrations.
          </p>
        </div>

        <Link
          href="/organiser/events/new"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#C23E73] hover:bg-[#86396E] text-white text-xs font-bold self-start"
        >
          <CalendarPlus className="w-4 h-4" />
          <span>Create Event</span>
        </Link>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
          {error}
        </div>
      )}

      {events.length === 0 ? (
        <div className="hairline-card rounded-2xl p-10 bg-white text-center space-y-3">
          <p className="text-sm font-bold text-[#1D356D]">You have no events yet</p>
          <Link
            href="/organiser/events/new"
            className="inline-block px-5 py-2.5 rounded-xl bg-[#C23E73] text-white text-xs font-bold"
          >
            Create Your First Event
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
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
                <h2 className="text-lg font-bold text-[#141D38]">{ev.title}</h2>
                <p className="text-xs text-[#585C75]">
                  {formatEventDateRange(ev.start_at, ev.end_at)} · {ev.venue}
                </p>
                <p className="text-xs font-mono text-[#1D356D]">
                  {ev.health.confirmedCount}/{ev.capacity} confirmed ·{" "}
                  {ev.health.waitlistedCount} waitlisted · {ev.health.attendedCount} checked in
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {ev.publication_status !== "suspended" && (
                  <button
                    type="button"
                    disabled={busyId === ev.id}
                    onClick={() => toggleStatus(ev)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#52366F]/20 text-xs font-bold text-[#1D356D] hover:bg-[#F7F6FB] disabled:opacity-60"
                  >
                    {ev.publication_status === "published" ? (
                      <>
                        <Lock className="w-3.5 h-3.5 text-amber-600" />
                        <span>Unpublish</span>
                      </>
                    ) : (
                      <>
                        <Globe className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Publish</span>
                      </>
                    )}
                  </button>
                )}

                <Link
                  href={`/organiser/events/${ev.id}/edit`}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#1D356D] hover:bg-[#52366F] text-white text-xs font-bold"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Edit</span>
                </Link>

                <Link
                  href={`/organiser/registrations?eventId=${ev.id}`}
                  className="px-3.5 py-2 rounded-xl bg-[#F7F6FB] border border-[#52366F]/15 text-xs font-bold text-[#1D356D] hover:border-[#C23E73]"
                >
                  Registrations
                </Link>

                {ev.publication_status === "published" && (
                  <Link
                    href={`/events/${ev.slug}`}
                    className="p-2 rounded-xl border border-[#52366F]/15 text-[#585C75] hover:text-[#C23E73]"
                    title="View public page"
                  >
                    <ExternalLink className="w-4 h-4" />
                  </Link>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
