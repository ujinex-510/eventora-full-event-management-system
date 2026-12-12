import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  Calendar,
  Globe,
  Info,
  Mail,
  MapPin,
  Megaphone,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import { EventHealthPanel } from "@/components/event-health-panel";
import { EventRegistrationPanel } from "@/components/event-registration-panel";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { PublicationStatusBadge } from "@/components/status-badge";
import { getCurrentUser } from "@/lib/auth";
import { getEventDetailBySlug } from "@/lib/repository";
import { formatDateTime, formatEventDateRange } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function EventDetailsPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const user = await getCurrentUser();
  const detail = await getEventDetailBySlug(slug, user);

  if (!detail) {
    notFound();
  }

  const { event, announcements, viewerRegistration, viewerTicket } = detail;

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader user={user} />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-8 space-y-8">
        <div className="flex items-center justify-between gap-4">
          <Link
            href="/events"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1D356D] hover:text-[#C23E73]"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Explore Events</span>
          </Link>
          <PublicationStatusBadge status={event.publication_status} />
        </div>

        {/* Hero Banner */}
        <section className="hairline-card rounded-3xl overflow-hidden bg-white">
          <div className="relative h-64 sm:h-80 bg-[#1D356D]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={event.cover_image || "/covers/tech-conference.svg"}
              alt={event.title}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#101B3B]/95 via-[#101B3B]/35 to-transparent" />
            <div className="absolute bottom-6 left-6 right-6 text-white space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-3 py-1 rounded-full text-xs font-bold bg-[#C23E73] text-white">
                  {event.category}
                </span>
                <span className="px-3 py-1 rounded-full text-xs font-semibold bg-white/15 border border-white/20 capitalize">
                  {event.event_mode} Mode
                </span>
                {event.approval_required && (
                  <span className="px-3 py-1 rounded-full text-xs font-semibold bg-amber-400/20 border border-amber-300/30 text-amber-100">
                    Organiser Approval Required
                  </span>
                )}
              </div>
              <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight">
                {event.title}
              </h1>
              <p className="text-sm text-white/85 max-w-3xl">{event.short_description}</p>
            </div>
          </div>
        </section>

        {/* Two-column Operational Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Content Column */}
          <div className="lg:col-span-7 space-y-6">
            <div className="hairline-card rounded-2xl p-6 bg-white grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#1D356D]/10 text-[#1D356D] flex items-center justify-center shrink-0">
                  <Calendar className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#86396E]">
                    Schedule
                  </p>
                  <p className="text-sm font-semibold text-[#141D38] mt-0.5">
                    {formatEventDateRange(event.start_at, event.end_at)}
                  </p>
                  <p className="text-xs text-[#585C75] mt-0.5">
                    Deadline: {formatDateTime(event.registration_deadline)}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#86396E]/10 text-[#86396E] flex items-center justify-center shrink-0">
                  <MapPin className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#86396E]">
                    Venue & Access
                  </p>
                  <p className="text-sm font-semibold text-[#141D38] mt-0.5">
                    {event.venue}
                  </p>
                  {event.meeting_url && (
                    <p className="text-xs text-[#52366F] mt-0.5 inline-flex items-center gap-1 break-all">
                      <Globe className="w-3 h-3 shrink-0" />
                      <span>{event.meeting_url}</span>
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#52366F]/10 text-[#52366F] flex items-center justify-center shrink-0">
                  <UserCheck className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#86396E]">
                    Organiser
                  </p>
                  <p className="text-sm font-semibold text-[#141D38] mt-0.5">
                    {event.organiser_name || event.organiser?.full_name}
                  </p>
                  {event.contact_email && (
                    <p className="text-xs text-[#585C75] mt-0.5 inline-flex items-center gap-1">
                      <Mail className="w-3 h-3" />
                      <span>{event.contact_email}</span>
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#C23E73]/10 text-[#C23E73] flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#86396E]">
                    Eligibility
                  </p>
                  <p className="text-xs text-[#141D38] mt-0.5 leading-relaxed">
                    {event.eligibility || "Open to all verified EVENTORA participants."}
                  </p>
                </div>
              </div>
            </div>

            <div className="hairline-card rounded-2xl p-6 bg-white space-y-4">
              <h2 className="text-xl font-extrabold text-[#1D356D]">About This Event</h2>
              <div className="text-sm text-[#141D38] leading-relaxed whitespace-pre-line">
                {event.description}
              </div>

              {event.registration_instructions && (
                <div className="mt-4 p-4 rounded-xl bg-[#F7F6FB] border border-[#52366F]/15 flex items-start gap-3">
                  <Info className="w-4 h-4 text-[#86396E] shrink-0 mt-0.5" />
                  <div className="text-xs text-[#141D38]">
                    <p className="font-bold text-[#1D356D]">Registration Instructions</p>
                    <p className="mt-1 text-[#585C75]">
                      {event.registration_instructions}
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Event Announcements */}
            <div className="hairline-card rounded-2xl p-6 bg-white space-y-4">
              <div className="flex items-center gap-2">
                <Megaphone className="w-4 h-4 text-[#C23E73]" />
                <h2 className="text-lg font-extrabold text-[#1D356D]">
                  Organiser Announcements
                </h2>
              </div>

              {announcements.length === 0 ? (
                <p className="text-xs text-[#585C75]">
                  No announcements have been posted for this event yet.
                </p>
              ) : (
                <div className="space-y-3">
                  {announcements.map((ann) => (
                    <div
                      key={ann.id}
                      className="p-4 rounded-xl bg-[#F7F6FB] border border-[#52366F]/10"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-sm font-bold text-[#1D356D]">{ann.title}</h3>
                        <span className="text-[11px] font-mono text-[#585C75]">
                          {formatDateTime(ann.created_at)}
                        </span>
                      </div>
                      <p className="text-xs text-[#585C75] mt-1.5 leading-relaxed">
                        {ann.message}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right Action & Telemetry Column */}
          <div className="lg:col-span-5 space-y-6 lg:sticky lg:top-24">
            <EventRegistrationPanel
              event={event}
              user={user}
              existingRegistration={viewerRegistration}
              existingTicket={viewerTicket}
            />
            <EventHealthPanel health={event.health} capacity={event.capacity} />
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
