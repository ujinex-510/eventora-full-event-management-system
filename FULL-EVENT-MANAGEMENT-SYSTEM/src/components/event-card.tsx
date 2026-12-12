import Link from "next/link";
import { ArrowRight, Calendar, MapPin, Users } from "lucide-react";
import type { EventWithStats } from "@/lib/types";
import { formatEventDateRange } from "@/lib/utils";
import { EventHealthBadge } from "./status-badge";

export function EventCard({
  event,
  variant = "standard",
}: {
  event: EventWithStats;
  variant?: "spotlight" | "horizontal" | "standard";
}) {
  if (variant === "spotlight") {
    return (
      <article className="group hairline-card rounded-3xl overflow-hidden flex flex-col justify-between h-full">
        <div className="relative h-64 sm:h-72 overflow-hidden bg-[#1D356D]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={event.cover_image || "/covers/tech-conference.svg"}
            alt={event.title}
            className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#101B3B]/90 via-[#101B3B]/20 to-transparent" />
          <div className="absolute top-4 left-4 right-4 flex items-center justify-between gap-2">
            <span className="px-3 py-1 rounded-full text-xs font-semibold bg-white/95 text-[#1D356D] shadow-sm">
              {event.category}
            </span>
            <EventHealthBadge status={event.health.status} />
          </div>
          <div className="absolute bottom-4 left-5 right-5 text-white">
            <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#F4A8C7]">
              Spotlight Event · {event.event_mode}
            </span>
            <h3 className="text-2xl font-bold tracking-tight mt-1 leading-snug">
              {event.title}
            </h3>
          </div>
        </div>

        <div className="p-6 flex-1 flex flex-col justify-between gap-5">
          <p className="text-sm text-[#585C75] leading-relaxed">{event.short_description}</p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-[#141D38] bg-[#F7F6FB] p-3.5 rounded-2xl border border-[#52366F]/10">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-[#86396E] shrink-0" />
              <span className="truncate font-medium">
                {formatEventDateRange(event.start_at, event.end_at)}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-[#86396E] shrink-0" />
              <span className="truncate font-medium">{event.venue}</span>
            </div>
          </div>

          <div className="flex items-center justify-between gap-4 pt-2 border-t border-[#52366F]/10">
            <div>
              <p className="text-xs text-[#585C75]">
                Hosted by <strong className="text-[#1D356D]">{event.organiser_name || event.organiser?.full_name}</strong>
              </p>
              <p className="text-xs font-semibold text-[#86396E] mt-0.5">
                {event.health.remainingSeats} of {event.capacity} seats available
              </p>
            </div>

            <Link
              href={`/events/${event.slug}`}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#1D356D] hover:bg-[#C23E73] text-white text-sm font-semibold transition-colors shrink-0"
            >
              <span>View Details</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </article>
    );
  }

  if (variant === "horizontal") {
    return (
      <article className="group hairline-card rounded-2xl overflow-hidden flex flex-col sm:flex-row">
        <div className="sm:w-44 h-40 sm:h-auto shrink-0 relative bg-[#1D356D] overflow-hidden">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={event.cover_image || "/covers/hackathon.svg"}
            alt={event.title}
            className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
          />
          <span className="absolute top-3 left-3 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-white/95 text-[#1D356D]">
            {event.event_mode}
          </span>
        </div>

        <div className="p-5 flex-1 flex flex-col justify-between gap-3">
          <div>
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#86396E]">
                {event.category}
              </span>
              <EventHealthBadge status={event.health.status} />
            </div>
            <h3 className="text-base font-bold text-[#141D38] mt-1.5 leading-snug group-hover:text-[#C23E73] transition-colors">
              <Link href={`/events/${event.slug}`}>{event.title}</Link>
            </h3>
            <p className="text-xs text-[#585C75] mt-1.5 line-clamp-2">
              {event.short_description}
            </p>
          </div>

          <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#52366F]/10 text-xs">
            <span className="inline-flex items-center gap-1.5 text-[#585C75] font-medium">
              <Users className="w-3.5 h-3.5 text-[#52366F]" />
              {event.health.remainingSeats}/{event.capacity} left
            </span>
            <Link
              href={`/events/${event.slug}`}
              className="inline-flex items-center gap-1 font-semibold text-[#1D356D] hover:text-[#C23E73]"
            >
              <span>View Details</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </article>
    );
  }

  return (
    <article className="group hairline-card rounded-2xl overflow-hidden flex flex-col h-full">
      <div className="relative h-44 bg-[#1D356D] overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={event.cover_image || "/covers/tech-conference.svg"}
          alt={event.title}
          className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
        />
        <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-white/95 text-[#1D356D]">
            {event.category}
          </span>
          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#1D356D]/85 text-white capitalize">
            {event.event_mode}
          </span>
        </div>
      </div>

      <div className="p-5 flex-1 flex flex-col justify-between gap-4">
        <div>
          <div className="flex items-center justify-between gap-2 mb-2">
            <EventHealthBadge status={event.health.status} />
            <span className="text-[11px] font-mono text-[#585C75]">
              {event.health.deadlineLabel}
            </span>
          </div>
          <h3 className="text-lg font-bold text-[#141D38] leading-snug group-hover:text-[#C23E73] transition-colors">
            <Link href={`/events/${event.slug}`}>{event.title}</Link>
          </h3>
          <p className="text-xs text-[#585C75] mt-2 line-clamp-2 leading-relaxed">
            {event.short_description}
          </p>
        </div>

        <div className="space-y-3">
          <div className="space-y-1.5 text-xs text-[#585C75]">
            <div className="flex items-center gap-2">
              <Calendar className="w-3.5 h-3.5 text-[#86396E] shrink-0" />
              <span className="truncate">{formatEventDateRange(event.start_at, event.end_at)}</span>
            </div>
            <div className="flex items-center gap-2">
              <MapPin className="w-3.5 h-3.5 text-[#86396E] shrink-0" />
              <span className="truncate">{event.venue}</span>
            </div>
          </div>

          {/* Seat Utilization Micro-Bar */}
          <div>
            <div className="flex items-center justify-between text-[11px] font-medium mb-1">
              <span className="text-[#141D38]">
                {event.health.remainingSeats} seats left
              </span>
              <span className="text-[#585C75]">{event.health.seatUtilizationPct}% full</span>
            </div>
            <div className="h-1.5 rounded-full bg-[#52366F]/10 overflow-hidden">
              <div
                className="h-full rounded-full bg-[#86396E]"
                style={{ width: `${event.health.seatUtilizationPct}%` }}
              />
            </div>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-[#52366F]/10">
            <span className="text-xs text-[#585C75] truncate max-w-[140px]">
              {event.organiser_name || event.organiser?.full_name}
            </span>
            <Link
              href={`/events/${event.slug}`}
              className="inline-flex items-center gap-1 text-xs font-bold text-[#1D356D] hover:text-[#C23E73]"
            >
              <span>View Details</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}
