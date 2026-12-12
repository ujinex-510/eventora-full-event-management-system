"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Loader2, Megaphone, Send } from "lucide-react";
import type { AnnouncementRecord, EventWithStats } from "@/lib/types";
import { formatDateTime } from "@/lib/utils";

export function OrganiserAnnouncementsClient({
  events,
  announcements,
}: {
  events: EventWithStats[];
  announcements: (AnnouncementRecord & { event_title: string })[];
}) {
  const router = useRouter();
  const [eventId, setEventId] = useState(events[0]?.id ?? "");
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSent(false);
    try {
      const res = await fetch("/api/announcements", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ event_id: eventId, title, message }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Failed to publish");
      setTitle("");
      setMessage("");
      setSent(true);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Publish failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <form
        onSubmit={handlePublish}
        className="lg:col-span-5 hairline-card rounded-2xl p-6 bg-white space-y-4"
      >
        <div>
          <h1 className="text-xl font-extrabold text-[#1D356D] inline-flex items-center gap-2">
            <Megaphone className="w-5 h-5 text-[#C23E73]" />
            Broadcast Announcement
          </h1>
          <p className="text-xs text-[#585C75] mt-1">
            Publishes to the event page and dispatches in-app notifications to all
            confirmed, waitlisted, and pending participants.
          </p>
        </div>

        {sent && (
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800 inline-flex items-center gap-2 w-full">
            <CheckCircle2 className="w-4 h-4" />
            <span>Announcement published and notifications dispatched.</span>
          </div>
        )}
        {error && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
            {error}
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold text-[#1D356D] mb-1">
            Target Event
          </label>
          <select
            value={eventId}
            onChange={(e) => setEventId(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#52366F]/20 bg-[#F7F6FB] text-sm"
          >
            {events.map((ev) => (
              <option key={ev.id} value={ev.id}>
                {ev.title}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#1D356D] mb-1">
            Announcement Headline
          </label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Check-In Desk Opens 30 Minutes Early"
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#52366F]/20 bg-[#F7F6FB] text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#1D356D] mb-1">
            Message
          </label>
          <textarea
            rows={4}
            required
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Share schedule updates, venue gates, or preparation instructions..."
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#52366F]/20 bg-[#F7F6FB] text-sm"
          />
        </div>

        <button
          type="submit"
          disabled={loading || events.length === 0}
          className="w-full py-2.5 rounded-xl bg-[#C23E73] hover:bg-[#86396E] text-white text-xs font-bold inline-flex items-center justify-center gap-2 disabled:opacity-60"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
          <span>Publish & Notify Participants</span>
        </button>
      </form>

      <div className="lg:col-span-7 hairline-card rounded-2xl p-6 bg-white space-y-4">
        <h2 className="text-base font-extrabold text-[#1D356D]">
          Published Announcements ({announcements.length})
        </h2>

        {announcements.length === 0 ? (
          <p className="text-xs text-[#585C75]">No announcements published yet.</p>
        ) : (
          <div className="space-y-3">
            {announcements.map((a) => (
              <div
                key={a.id}
                className="p-4 rounded-xl bg-[#F7F6FB] border border-[#52366F]/10 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#86396E]">{a.event_title}</span>
                  <span className="text-[11px] font-mono text-[#585C75]">
                    {formatDateTime(a.created_at)}
                  </span>
                </div>
                <h3 className="text-sm font-bold text-[#141D38]">{a.title}</h3>
                <p className="text-xs text-[#585C75] leading-relaxed">{a.message}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
