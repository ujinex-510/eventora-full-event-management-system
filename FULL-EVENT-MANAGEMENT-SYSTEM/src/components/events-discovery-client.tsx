"use client";

import { useEffect, useState } from "react";
import { AlertCircle, Filter, Loader2, RotateCcw, Search } from "lucide-react";
import { EVENT_CATEGORIES } from "@/lib/seed-data";
import type { EventWithStats } from "@/lib/types";
import { EventCard } from "./event-card";

interface EventsDiscoveryClientProps {
  initialEvents: EventWithStats[];
  initialCategory?: string;
}

export function EventsDiscoveryClient({
  initialEvents,
  initialCategory = "all",
}: EventsDiscoveryClientProps) {
  const [events, setEvents] = useState<EventWithStats[]>(initialEvents);
  const [q, setQ] = useState("");
  const [category, setCategory] = useState(initialCategory);
  const [mode, setMode] = useState("all");
  const [location, setLocation] = useState("");
  const [availability, setAvailability] = useState<"all" | "open" | "waitlist">("all");
  const [dateWindow, setDateWindow] = useState<"all" | "week" | "month">("all");
  const [sort, setSort] = useState<"upcoming" | "popular">("upcoming");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchFiltered = async (params: {
    q: string;
    category: string;
    mode: string;
    location: string;
    availability: string;
    dateWindow: string;
    sort: string;
  }) => {
    setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams();
      if (params.q) qs.set("q", params.q);
      if (params.category !== "all") qs.set("category", params.category);
      if (params.mode !== "all") qs.set("mode", params.mode);
      if (params.location) qs.set("location", params.location);
      if (params.availability !== "all") qs.set("availability", params.availability);
      if (params.dateWindow !== "all") qs.set("dateWindow", params.dateWindow);
      qs.set("sort", params.sort);

      const res = await fetch(`/api/events?${qs.toString()}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Failed to fetch events");
      setEvents(json.events);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load events");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchFiltered({ q, category, mode, location, availability, dateWindow, sort });
    }, 180);
    return () => clearTimeout(timer);
  }, [q, category, mode, location, availability, dateWindow, sort]);

  const resetFilters = () => {
    setQ("");
    setCategory("all");
    setMode("all");
    setLocation("");
    setAvailability("all");
    setDateWindow("all");
    setSort("upcoming");
  };

  return (
    <div className="space-y-8">
      {/* Filter Command Bar */}
      <div className="hairline-card rounded-3xl p-5 sm:p-6 bg-white space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5">
          <div className="md:col-span-5 relative">
            <Search className="w-4 h-4 text-[#585C75] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search events by title, topic, or track..."
              aria-label="Search events"
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#52366F]/20 bg-[#F7F6FB] text-sm focus:outline-none focus:ring-2 focus:ring-[#C23E73]"
            />
          </div>

          <div className="md:col-span-3">
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              aria-label="Filter by category"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#52366F]/20 bg-[#F7F6FB] text-sm focus:outline-none focus:ring-2 focus:ring-[#C23E73]"
            >
              <option value="all">All Categories</option>
              {EVENT_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              value={mode}
              onChange={(e) => setMode(e.target.value)}
              aria-label="Filter by event mode"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#52366F]/20 bg-[#F7F6FB] text-sm focus:outline-none focus:ring-2 focus:ring-[#C23E73]"
            >
              <option value="all">All Modes</option>
              <option value="offline">Offline</option>
              <option value="online">Online</option>
              <option value="hybrid">Hybrid</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as "upcoming" | "popular")}
              aria-label="Sort events"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#52366F]/20 bg-[#F7F6FB] text-sm focus:outline-none focus:ring-2 focus:ring-[#C23E73]"
            >
              <option value="upcoming">Upcoming First</option>
              <option value="popular">Most Registered</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 pt-2 border-t border-[#52366F]/10 items-center">
          <input
            type="text"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="Filter by venue or city..."
            aria-label="Filter by location"
            className="px-3.5 py-2 rounded-xl border border-[#52366F]/20 bg-[#F7F6FB] text-xs focus:outline-none focus:ring-2 focus:ring-[#C23E73]"
          />

          <select
            value={dateWindow}
            onChange={(e) => setDateWindow(e.target.value as "all" | "week" | "month")}
            aria-label="Filter by date range"
            className="px-3.5 py-2 rounded-xl border border-[#52366F]/20 bg-[#F7F6FB] text-xs focus:outline-none focus:ring-2 focus:ring-[#C23E73]"
          >
            <option value="all">Any Upcoming Date</option>
            <option value="week">Next 7 Days</option>
            <option value="month">Next 30 Days</option>
          </select>

          <select
            value={availability}
            onChange={(e) =>
              setAvailability(e.target.value as "all" | "open" | "waitlist")
            }
            aria-label="Filter by seat availability"
            className="px-3.5 py-2 rounded-xl border border-[#52366F]/20 bg-[#F7F6FB] text-xs focus:outline-none focus:ring-2 focus:ring-[#C23E73]"
          >
            <option value="all">All Availability</option>
            <option value="open">Seats Available Now</option>
            <option value="waitlist">Waitlist Open</option>
          </select>

          <div className="flex items-center justify-between sm:justify-end gap-3">
            <span className="text-xs text-[#585C75] font-medium inline-flex items-center gap-1.5">
              {loading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#C23E73]" />
              ) : (
                <Filter className="w-3.5 h-3.5 text-[#86396E]" />
              )}
              {events.length} event{events.length === 1 ? "" : "s"}
            </span>
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#1D356D] hover:text-[#C23E73]"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </button>
          </div>
        </div>
      </div>

      {/* Results Area with Loading, Error, and Empty States */}
      {error ? (
        <div className="hairline-card rounded-2xl p-8 text-center space-y-3 border-rose-200 bg-rose-50/40">
          <AlertCircle className="w-8 h-8 text-rose-600 mx-auto" />
          <p className="text-sm font-bold text-rose-800">{error}</p>
          <button
            type="button"
            onClick={() =>
              fetchFiltered({ q, category, mode, location, availability, dateWindow, sort })
            }
            className="px-4 py-2 rounded-xl bg-[#1D356D] text-white text-xs font-semibold"
          >
            Retry
          </button>
        </div>
      ) : loading && events.length === 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-96 rounded-2xl bg-white/70 border border-[#52366F]/10 animate-pulse"
            />
          ))}
        </div>
      ) : events.length === 0 ? (
        <div className="hairline-card rounded-3xl p-12 text-center bg-white space-y-3">
          <p className="text-lg font-bold text-[#1D356D]">No matching events found</p>
          <p className="text-sm text-[#585C75] max-w-md mx-auto">
            Try clearing one of your filters or switching to all event modes and date windows.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#C23E73] text-white text-sm font-semibold"
          >
            <RotateCcw className="w-4 h-4" />
            Show All Events
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {events.map((event) => (
            <EventCard key={event.id} event={event} />
          ))}
        </div>
      )}
    </div>
  );
}
