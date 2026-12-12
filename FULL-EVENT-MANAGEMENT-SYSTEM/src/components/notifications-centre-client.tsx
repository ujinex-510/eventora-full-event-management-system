"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bell, CheckCheck, Megaphone } from "lucide-react";
import type { AnnouncementRecord, NotificationRecord } from "@/lib/types";
import { formatDateTime, formatRelativeTime } from "@/lib/utils";

export function NotificationsCentreClient({
  notifications,
  announcements,
}: {
  notifications: NotificationRecord[];
  announcements: (AnnouncementRecord & { event_title: string; event_slug: string })[];
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  const unreadCount = notifications.filter((n) => !n.read_at).length;

  const markRead = async (id?: string) => {
    setBusy(true);
    try {
      await fetch("/api/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(id ? { id } : {}),
      });
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-7 hairline-card rounded-2xl p-6 bg-white space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-extrabold text-[#1D356D] inline-flex items-center gap-2">
              <Bell className="w-5 h-5 text-[#C23E73]" />
              Notification Centre
            </h1>
            <p className="text-xs text-[#585C75] mt-0.5">
              In-app alerts for registrations, waitlist promotions, approvals, and schedule
              changes.
            </p>
          </div>

          {unreadCount > 0 && (
            <button
              type="button"
              disabled={busy}
              onClick={() => markRead()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#1D356D] hover:bg-[#52366F] text-white text-xs font-bold"
            >
              <CheckCheck className="w-3.5 h-3.5" />
              <span>Mark All Read ({unreadCount})</span>
            </button>
          )}
        </div>

        {notifications.length === 0 ? (
          <p className="text-xs text-[#585C75] py-6">Your notification feed is empty.</p>
        ) : (
          <div className="space-y-2.5">
            {notifications.map((n) => (
              <div
                key={n.id}
                className={`p-4 rounded-xl border transition-colors ${
                  n.read_at
                    ? "bg-[#F7F6FB] border-[#52366F]/10"
                    : "bg-[#C23E73]/6 border-[#C23E73]/30"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      {!n.read_at && (
                        <span className="w-2 h-2 rounded-full bg-[#C23E73]" />
                      )}
                      <h2 className="text-sm font-bold text-[#141D38]">{n.title}</h2>
                    </div>
                    <p className="text-xs text-[#585C75] mt-1 leading-relaxed">
                      {n.message}
                    </p>
                  </div>
                  <span className="text-[11px] font-mono text-[#585C75] shrink-0">
                    {formatRelativeTime(n.created_at)}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2 mt-3 pt-2 border-t border-[#52366F]/10 text-xs">
                  <span className="uppercase tracking-wider text-[10px] font-bold text-[#86396E]">
                    {n.type}
                  </span>
                  <div className="flex items-center gap-3">
                    {n.link_url && (
                      <Link
                        href={n.link_url}
                        className="font-bold text-[#1D356D] hover:text-[#C23E73]"
                      >
                        View →
                      </Link>
                    )}
                    {!n.read_at && (
                      <button
                        type="button"
                        onClick={() => markRead(n.id)}
                        className="font-semibold text-[#585C75] hover:text-[#1D356D]"
                      >
                        Mark read
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="lg:col-span-5 hairline-card rounded-2xl p-6 bg-white space-y-4">
        <h2 className="text-lg font-extrabold text-[#1D356D] inline-flex items-center gap-2">
          <Megaphone className="w-4 h-4 text-[#86396E]" />
          Event Announcements Feed
        </h2>
        {announcements.length === 0 ? (
          <p className="text-xs text-[#585C75]">
            No announcements yet for your registered events.
          </p>
        ) : (
          <div className="space-y-3">
            {announcements.map((a) => (
              <div
                key={a.id}
                className="p-4 rounded-xl bg-[#F7F6FB] border border-[#52366F]/10 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <Link
                    href={`/events/${a.event_slug}`}
                    className="text-xs font-bold text-[#86396E] hover:underline"
                  >
                    {a.event_title}
                  </Link>
                  <span className="text-[10px] font-mono text-[#585C75]">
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
