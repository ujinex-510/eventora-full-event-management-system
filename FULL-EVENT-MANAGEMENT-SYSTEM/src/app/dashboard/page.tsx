import Link from "next/link";
import { ArrowRight, Bell, Calendar, Clock, MapPin, Megaphone, Ticket } from "lucide-react";
import { QrSmartPassCard } from "@/components/qr-smartpass-card";
import { RegistrationStatusBadge } from "@/components/status-badge";
import { getCurrentUser } from "@/lib/auth";
import {
  listParticipantRegistrations,
  listUserNotifications,
} from "@/lib/repository";
import { formatEventDateRange, formatRelativeTime, getNowMs } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function ParticipantDashboardPage() {
  const user = (await getCurrentUser())!;
  const [registrations, notifData] = await Promise.all([
    listParticipantRegistrations(user.id),
    listUserNotifications(user.id),
  ]);

  const now = getNowMs();
  const activeRegs = registrations.filter(
    (r) => !["cancelled", "rejected"].includes(r.status)
  );
  const confirmedCount = registrations.filter((r) =>
    ["confirmed", "attended"].includes(r.status)
  ).length;
  const waitlistedCount = registrations.filter((r) => r.status === "waitlisted").length;

  const upcomingConfirmed = activeRegs
    .filter(
      (r) =>
        r.event &&
        ["confirmed", "waitlisted", "pending"].includes(r.status) &&
        new Date(r.event.end_at).getTime() >= now
    )
    .sort(
      (a, b) =>
        new Date(a.event!.start_at).getTime() - new Date(b.event!.start_at).getTime()
    );

  const nextConfirmed = upcomingConfirmed.find((r) => r.status === "confirmed");
  let countdownText = "No upcoming confirmed event";
  if (nextConfirmed?.event) {
    const diffMs = new Date(nextConfirmed.event.start_at).getTime() - now;
    if (diffMs <= 0) {
      countdownText = "Happening now";
    } else {
      const days = Math.floor(diffMs / 86400000);
      const hours = Math.floor((diffMs % 86400000) / 3600000);
      countdownText = `${days}d ${hours}h until kickoff`;
    }
  }

  return (
    <div className="space-y-8">
      {/* Welcome & Live Countdown Banner */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 hairline-card rounded-3xl p-6 sm:p-8 bg-white flex flex-col justify-between gap-6">
          <div>
            <span className="text-xs font-bold uppercase tracking-[0.16em] text-[#86396E]">
              Participant Hub
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#1D356D] mt-1">
              Welcome back, {user.full_name}
            </h1>
            <p className="text-sm text-[#585C75] mt-1">
              {user.organization || "EVENTORA Member"} · Track registrations, SmartPass QR
              tickets, and real-time waitlist promotions.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3.5">
            <div className="p-4 rounded-2xl bg-[#F7F6FB] border border-[#52366F]/10">
              <p className="text-xs text-[#585C75]">Total Registrations</p>
              <p className="text-2xl font-extrabold font-mono text-[#1D356D] mt-1">
                {registrations.length}
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-[#F7F6FB] border border-[#52366F]/10">
              <p className="text-xs text-[#585C75]">Confirmed</p>
              <p className="text-2xl font-extrabold font-mono text-emerald-700 mt-1">
                {confirmedCount}
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-[#F7F6FB] border border-[#52366F]/10">
              <p className="text-xs text-[#585C75]">Waitlisted</p>
              <p className="text-2xl font-extrabold font-mono text-[#86396E] mt-1">
                {waitlistedCount}
              </p>
            </div>
          </div>
        </div>

        {/* Upcoming Countdown Widget */}
        <div className="lg:col-span-5 vignette-ticket rounded-3xl p-6 sm:p-7 text-white flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#F4A8C7]">
              <Clock className="w-4 h-4" />
              Next Event Countdown
            </span>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-mono bg-white/15">
              {countdownText}
            </span>
          </div>

          {nextConfirmed?.event ? (
            <div className="space-y-2 my-4">
              <h2 className="text-xl font-extrabold leading-snug">
                {nextConfirmed.event.title}
              </h2>
              <p className="text-xs text-white/80 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-[#F4A8C7]" />
                {formatEventDateRange(
                  nextConfirmed.event.start_at,
                  nextConfirmed.event.end_at
                )}
              </p>
              <p className="text-xs text-white/80 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#F4A8C7]" />
                {nextConfirmed.event.venue}
              </p>
            </div>
          ) : (
            <div className="my-4">
              <p className="text-sm text-white/85">
                You have no upcoming confirmed events yet.
              </p>
            </div>
          )}

          <div className="flex items-center justify-between pt-3 border-t border-white/15">
            {nextConfirmed?.ticket ? (
              <span className="font-mono text-xs text-[#F4A8C7]">
                Pass: {nextConfirmed.ticket.unique_ticket_code}
              </span>
            ) : (
              <span className="text-xs text-white/70">Discover open seats</span>
            )}
            <Link
              href={nextConfirmed ? "/dashboard/tickets" : "/events"}
              className="inline-flex items-center gap-1 text-xs font-bold text-white hover:text-[#F4A8C7]"
            >
              <span>{nextConfirmed ? "Open QR Pass" : "Explore Events"}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>

      {/* Main Content Split: Upcoming Schedule & Announcements/Notifications */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Upcoming Registered Events + Featured Pass */}
        <div className="lg:col-span-7 space-y-6">
          <div className="hairline-card rounded-2xl p-6 bg-white space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-extrabold text-[#1D356D]">
                Upcoming Registered Events
              </h2>
              <Link
                href="/dashboard/registrations"
                className="text-xs font-bold text-[#C23E73] hover:underline"
              >
                Manage All →
              </Link>
            </div>

            {upcomingConfirmed.length === 0 ? (
              <div className="p-6 rounded-xl bg-[#F7F6FB] text-center space-y-2">
                <p className="text-sm font-semibold text-[#1D356D]">
                  No upcoming registrations
                </p>
                <Link
                  href="/events"
                  className="inline-block px-4 py-2 rounded-xl bg-[#C23E73] text-white text-xs font-bold"
                >
                  Browse Events
                </Link>
              </div>
            ) : (
              <div className="space-y-3">
                {upcomingConfirmed.slice(0, 4).map((reg) => (
                  <div
                    key={reg.id}
                    className="p-4 rounded-xl bg-[#F7F6FB] border border-[#52366F]/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <RegistrationStatusBadge status={reg.status} />
                        <span className="text-[11px] font-semibold text-[#86396E]">
                          {reg.event?.category}
                        </span>
                      </div>
                      <Link
                        href={`/events/${reg.event?.slug}`}
                        className="block text-sm font-bold text-[#141D38] hover:text-[#C23E73]"
                      >
                        {reg.event?.title}
                      </Link>
                      <p className="text-xs text-[#585C75]">
                        {reg.event &&
                          formatEventDateRange(reg.event.start_at, reg.event.end_at)}
                      </p>
                    </div>
                    {reg.ticket && (
                      <span className="font-mono text-[11px] px-2.5 py-1 rounded-lg bg-white border border-[#52366F]/15 text-[#1D356D] self-start sm:self-center">
                        {reg.ticket.unique_ticket_code}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {nextConfirmed?.event && nextConfirmed.ticket && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-extrabold text-[#1D356D] inline-flex items-center gap-2">
                  <Ticket className="w-4 h-4 text-[#C23E73]" />
                  Primary Digital QR SmartPass
                </h2>
                <Link
                  href="/dashboard/tickets"
                  className="text-xs font-bold text-[#1D356D] hover:text-[#C23E73]"
                >
                  All Passes →
                </Link>
              </div>
              <QrSmartPassCard
                eventTitle={nextConfirmed.event.title}
                eventDateStart={nextConfirmed.event.start_at}
                eventDateEnd={nextConfirmed.event.end_at}
                venue={nextConfirmed.event.venue}
                participantName={user.full_name}
                ticketCode={nextConfirmed.ticket.unique_ticket_code}
                registrationStatus={nextConfirmed.status}
                ticketStatus={nextConfirmed.ticket.status}
              />
            </div>
          )}
        </div>

        {/* Right: Recent Announcements & Notifications */}
        <div className="lg:col-span-5 space-y-6">
          <div className="hairline-card rounded-2xl p-6 bg-white space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold text-[#1D356D] inline-flex items-center gap-2">
                <Bell className="w-4 h-4 text-[#C23E73]" />
                Recent Alerts
              </h2>
              <Link
                href="/dashboard/notifications"
                className="text-xs font-bold text-[#C23E73] hover:underline"
              >
                Open Centre
              </Link>
            </div>

            {notifData.notifications.length === 0 ? (
              <p className="text-xs text-[#585C75]">No notifications yet.</p>
            ) : (
              <div className="space-y-2.5">
                {notifData.notifications.slice(0, 4).map((n) => (
                  <div
                    key={n.id}
                    className={`p-3.5 rounded-xl border text-xs ${
                      n.read_at
                        ? "bg-[#F7F6FB] border-[#52366F]/10"
                        : "bg-[#C23E73]/6 border-[#C23E73]/25"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-[#1D356D]">{n.title}</span>
                      <span className="text-[10px] font-mono text-[#585C75]">
                        {formatRelativeTime(n.created_at)}
                      </span>
                    </div>
                    <p className="text-[#585C75] mt-1 leading-relaxed">{n.message}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="hairline-card rounded-2xl p-6 bg-white space-y-4">
            <h2 className="text-base font-extrabold text-[#1D356D] inline-flex items-center gap-2">
              <Megaphone className="w-4 h-4 text-[#86396E]" />
              Event Announcements
            </h2>
            {notifData.announcements.length === 0 ? (
              <p className="text-xs text-[#585C75]">
                Announcements from your registered events will appear here.
              </p>
            ) : (
              <div className="space-y-3">
                {notifData.announcements.slice(0, 3).map((ann) => (
                  <div
                    key={ann.id}
                    className="p-3.5 rounded-xl bg-[#F7F6FB] border border-[#52366F]/10 text-xs"
                  >
                    <p className="text-[11px] font-bold text-[#86396E]">{ann.event_title}</p>
                    <p className="font-bold text-[#141D38] mt-0.5">{ann.title}</p>
                    <p className="text-[#585C75] mt-1">{ann.message}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
