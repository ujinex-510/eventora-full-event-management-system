"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, CheckCircle2, Loader2, Save, Send } from "lucide-react";
import { EVENT_CATEGORIES } from "@/lib/seed-data";
import type { EventMode, EventRecord, PublicationStatus } from "@/lib/types";

const COVER_PRESETS = [
  { label: "Tech Conference", path: "/covers/tech-conference.svg" },
  { label: "Hackathon", path: "/covers/hackathon.svg" },
  { label: "Coding Showdown", path: "/covers/coding-comp.svg" },
  { label: "Workshop Lab", path: "/covers/workshop.svg" },
  { label: "Cultural Festival", path: "/covers/cultural-fest.svg" },
  { label: "Entrepreneurship", path: "/covers/entrepreneurship.svg" },
  { label: "Career Day", path: "/covers/career-dev.svg" },
  { label: "Networking", path: "/covers/networking.svg" },
];

function toDateInput(iso?: string, offsetDays = 7): string {
  if (!iso) {
    const d = new Date(Date.now() + offsetDays * 86400000);
    return d.toISOString().slice(0, 10);
  }
  return new Date(iso).toISOString().slice(0, 10);
}

function toTimeInput(iso?: string, fallback = "10:00"): string {
  if (!iso) return fallback;
  const d = new Date(iso);
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

export function EventFormClient({
  mode,
  initialEvent,
  defaultContactEmail,
  defaultOrganiserName,
}: {
  mode: "create" | "edit";
  initialEvent?: EventRecord;
  defaultContactEmail: string;
  defaultOrganiserName: string;
}) {
  const router = useRouter();
  const [title, setTitle] = useState(initialEvent?.title ?? "");
  const [shortDesc, setShortDesc] = useState(initialEvent?.short_description ?? "");
  const [description, setDescription] = useState(initialEvent?.description ?? "");
  const [category, setCategory] = useState(
    initialEvent?.category ?? EVENT_CATEGORIES[0]
  );
  const [coverImage, setCoverImage] = useState(
    initialEvent?.cover_image ?? "/covers/tech-conference.svg"
  );
  const [eventMode, setEventMode] = useState<EventMode>(
    initialEvent?.event_mode ?? "offline"
  );
  const [venue, setVenue] = useState(initialEvent?.venue ?? "");
  const [meetingUrl, setMeetingUrl] = useState(initialEvent?.meeting_url ?? "");

  const [startDate, setStartDate] = useState(() => toDateInput(initialEvent?.start_at, 7));
  const [startTime, setStartTime] = useState(toTimeInput(initialEvent?.start_at, "10:00"));
  const [endDate, setEndDate] = useState(() => toDateInput(initialEvent?.end_at, 7));
  const [endTime, setEndTime] = useState(toTimeInput(initialEvent?.end_at, "17:00"));
  const [deadlineDate, setDeadlineDate] = useState(() =>
    toDateInput(initialEvent?.registration_deadline, 6)
  );
  const [deadlineTime, setDeadlineTime] = useState(
    toTimeInput(initialEvent?.registration_deadline, "23:59")
  );

  const [capacity, setCapacity] = useState(initialEvent?.capacity ?? 100);
  const [waitlistEnabled, setWaitlistEnabled] = useState(
    initialEvent?.waitlist_enabled ?? true
  );
  const [approvalRequired, setApprovalRequired] = useState(
    initialEvent?.approval_required ?? false
  );
  const [eligibility, setEligibility] = useState(initialEvent?.eligibility ?? "");
  const [instructions, setInstructions] = useState(
    initialEvent?.registration_instructions ?? ""
  );
  const [contactEmail, setContactEmail] = useState(
    initialEvent?.contact_email ?? defaultContactEmail
  );
  const [organiserName, setOrganiserName] = useState(
    initialEvent?.organiser_name ?? defaultOrganiserName
  );

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const submitWithStatus = async (status: Exclude<PublicationStatus, "suspended">) => {
    setSaving(true);
    setError(null);
    setSuccess(null);

    try {
      const start_at = new Date(`${startDate}T${startTime}:00`).toISOString();
      const end_at = new Date(`${endDate}T${endTime}:00`).toISOString();
      const registration_deadline = new Date(
        `${deadlineDate}T${deadlineTime}:00`
      ).toISOString();

      const payload = {
        title,
        short_description: shortDesc,
        description,
        category,
        cover_image: coverImage,
        event_mode: eventMode,
        venue,
        meeting_url: meetingUrl,
        start_at,
        end_at,
        registration_deadline,
        capacity: Number(capacity),
        waitlist_enabled: waitlistEnabled,
        approval_required: approvalRequired,
        publication_status: status,
        eligibility,
        registration_instructions: instructions,
        contact_email: contactEmail,
        organiser_name: organiserName,
      };

      const url =
        mode === "create" ? "/api/events" : `/api/events/${initialEvent!.id}`;
      const method = mode === "create" ? "POST" : "PATCH";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Failed to save event");

      setSuccess(
        status === "published"
          ? "Event published and visible in public discovery!"
          : "Event saved cleanly."
      );
      router.push("/organiser/events");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save event");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submitWithStatus(
          initialEvent?.publication_status === "published" ? "published" : "draft"
        );
      }}
      className="space-y-6"
    >
      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}
      {success && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-700 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      <div className="hairline-card rounded-2xl p-6 bg-white space-y-5">
        <h2 className="text-base font-extrabold text-[#1D356D]">
          1. Core Identity & Descriptions
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-[#1D356D] mb-1">
              Event Title *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Cloud Native Campus Summit 2027"
              className="w-full px-4 py-2.5 rounded-xl border border-[#52366F]/20 bg-[#F7F6FB] text-sm focus:outline-none focus:ring-2 focus:ring-[#C23E73]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#1D356D] mb-1">
              Category *
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-[#52366F]/20 bg-[#F7F6FB] text-sm"
            >
              {EVENT_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#1D356D] mb-1">
              Cover Artwork Preset or HTTPS URL
            </label>
            <select
              value={
                COVER_PRESETS.some((p) => p.path === coverImage) ? coverImage : "custom"
              }
              onChange={(e) => {
                if (e.target.value !== "custom") setCoverImage(e.target.value);
              }}
              className="w-full px-4 py-2.5 rounded-xl border border-[#52366F]/20 bg-[#F7F6FB] text-sm"
            >
              {COVER_PRESETS.map((p) => (
                <option key={p.path} value={p.path}>
                  {p.label}
                </option>
              ))}
              <option value="custom">Custom URL</option>
            </select>
            <input
              type="text"
              value={coverImage}
              onChange={(e) => setCoverImage(e.target.value)}
              placeholder="/covers/tech-conference.svg or https://..."
              className="w-full mt-2 px-3.5 py-2 rounded-xl border border-[#52366F]/15 bg-[#F7F6FB] text-xs font-mono"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-[#1D356D] mb-1">
              Short Summary * (displayed on discovery cards)
            </label>
            <input
              type="text"
              required
              value={shortDesc}
              onChange={(e) => setShortDesc(e.target.value)}
              placeholder="One or two crisp sentences describing why participants should attend."
              className="w-full px-4 py-2.5 rounded-xl border border-[#52366F]/20 bg-[#F7F6FB] text-sm"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-[#1D356D] mb-1">
              Full Event Description *
            </label>
            <textarea
              rows={5}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Outline tracks, speakers, prerequisites, and schedule highlights..."
              className="w-full px-4 py-2.5 rounded-xl border border-[#52366F]/20 bg-[#F7F6FB] text-sm"
            />
          </div>
        </div>
      </div>

      <div className="hairline-card rounded-2xl p-6 bg-white space-y-5">
        <h2 className="text-base font-extrabold text-[#1D356D]">
          2. Schedule, Venue & Mode
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#1D356D] mb-1">
              Event Mode *
            </label>
            <select
              value={eventMode}
              onChange={(e) => setEventMode(e.target.value as EventMode)}
              className="w-full px-4 py-2.5 rounded-xl border border-[#52366F]/20 bg-[#F7F6FB] text-sm"
            >
              <option value="offline">Offline (In-Person)</option>
              <option value="online">Online (Virtual)</option>
              <option value="hybrid">Hybrid</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-[#1D356D] mb-1">
              Venue / Platform Location *
            </label>
            <input
              type="text"
              required
              value={venue}
              onChange={(e) => setVenue(e.target.value)}
              placeholder="e.g. Main Auditorium, Block A or EVENTORA Live Stage"
              className="w-full px-4 py-2.5 rounded-xl border border-[#52366F]/20 bg-[#F7F6FB] text-sm"
            />
          </div>

          {(eventMode === "online" || eventMode === "hybrid") && (
            <div className="md:col-span-3">
              <label className="block text-xs font-semibold text-[#1D356D] mb-1">
                Meeting URL (https://)
              </label>
              <input
                type="url"
                value={meetingUrl}
                onChange={(e) => setMeetingUrl(e.target.value)}
                placeholder="https://meet.example.com/session"
                className="w-full px-4 py-2.5 rounded-xl border border-[#52366F]/20 bg-[#F7F6FB] text-sm"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-[#1D356D] mb-1">
              Start Date *
            </label>
            <input
              type="date"
              required
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-[#52366F]/20 bg-[#F7F6FB] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#1D356D] mb-1">
              Start Time *
            </label>
            <input
              type="time"
              required
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-[#52366F]/20 bg-[#F7F6FB] text-sm"
            />
          </div>
          <div />

          <div>
            <label className="block text-xs font-semibold text-[#1D356D] mb-1">
              End Date *
            </label>
            <input
              type="date"
              required
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-[#52366F]/20 bg-[#F7F6FB] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#1D356D] mb-1">
              End Time *
            </label>
            <input
              type="time"
              required
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-[#52366F]/20 bg-[#F7F6FB] text-sm"
            />
          </div>
          <div />

          <div>
            <label className="block text-xs font-semibold text-[#1D356D] mb-1">
              Registration Deadline Date *
            </label>
            <input
              type="date"
              required
              value={deadlineDate}
              onChange={(e) => setDeadlineDate(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-[#52366F]/20 bg-[#F7F6FB] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#1D356D] mb-1">
              Deadline Time *
            </label>
            <input
              type="time"
              required
              value={deadlineTime}
              onChange={(e) => setDeadlineTime(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-[#52366F]/20 bg-[#F7F6FB] text-sm"
            />
          </div>
        </div>
      </div>

      <div className="hairline-card rounded-2xl p-6 bg-white space-y-5">
        <h2 className="text-base font-extrabold text-[#1D356D]">
          3. SmartFlow Capacity, Approval & Organiser Metadata
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#1D356D] mb-1">
              Maximum Capacity *
            </label>
            <input
              type="number"
              min={1}
              max={50000}
              required
              value={capacity}
              onChange={(e) => setCapacity(Number(e.target.value))}
              className="w-full px-4 py-2.5 rounded-xl border border-[#52366F]/20 bg-[#F7F6FB] text-sm font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#1D356D] mb-1">
              Organiser Display Name
            </label>
            <input
              type="text"
              value={organiserName}
              onChange={(e) => setOrganiserName(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-[#52366F]/20 bg-[#F7F6FB] text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#1D356D] mb-1">
              Contact Email (Required to publish)
            </label>
            <input
              type="email"
              value={contactEmail}
              onChange={(e) => setContactEmail(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-[#52366F]/20 bg-[#F7F6FB] text-sm"
            />
          </div>

          <div className="md:col-span-3 grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <label className="flex items-start gap-3 p-4 rounded-xl bg-[#F7F6FB] border border-[#52366F]/15 cursor-pointer">
              <input
                type="checkbox"
                checked={waitlistEnabled}
                onChange={(e) => setWaitlistEnabled(e.target.checked)}
                className="mt-0.5 accent-[#C23E73]"
              />
              <div>
                <p className="text-xs font-bold text-[#1D356D]">
                  Enable SmartFlow Automatic Waitlist
                </p>
                <p className="text-[11px] text-[#585C75] mt-0.5">
                  Automatically queues overflow registrations and promotes FIFO when seats open.
                </p>
              </div>
            </label>

            <label className="flex items-start gap-3 p-4 rounded-xl bg-[#F7F6FB] border border-[#52366F]/15 cursor-pointer">
              <input
                type="checkbox"
                checked={approvalRequired}
                onChange={(e) => setApprovalRequired(e.target.checked)}
                className="mt-0.5 accent-[#1D356D]"
              />
              <div>
                <p className="text-xs font-bold text-[#1D356D]">
                  Require Manual Organiser Approval
                </p>
                <p className="text-[11px] text-[#585C75] mt-0.5">
                  New applications enter Pending state until you approve or reject them.
                </p>
              </div>
            </label>
          </div>

          <div className="md:col-span-3">
            <label className="block text-xs font-semibold text-[#1D356D] mb-1">
              Eligibility Requirements
            </label>
            <input
              type="text"
              value={eligibility}
              onChange={(e) => setEligibility(e.target.value)}
              placeholder="e.g. Open to undergraduate students and club members"
              className="w-full px-4 py-2.5 rounded-xl border border-[#52366F]/20 bg-[#F7F6FB] text-sm"
            />
          </div>

          <div className="md:col-span-3">
            <label className="block text-xs font-semibold text-[#1D356D] mb-1">
              Registration & Check-In Instructions
            </label>
            <textarea
              rows={2}
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              placeholder="Instructions shown on the event page before registration."
              className="w-full px-4 py-2.5 rounded-xl border border-[#52366F]/20 bg-[#F7F6FB] text-sm"
            />
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-end gap-3">
        <button
          type="button"
          disabled={saving}
          onClick={() => submitWithStatus("draft")}
          className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-[#52366F]/25 bg-white hover:bg-[#F7F6FB] text-[#1D356D] text-xs font-bold transition-colors disabled:opacity-60"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          <span>Save as Draft</span>
        </button>

        {mode === "edit" && initialEvent?.publication_status === "published" && (
          <button
            type="button"
            disabled={saving}
            onClick={() => submitWithStatus("unpublished")}
            className="px-5 py-3 rounded-xl border border-amber-300 bg-amber-50 text-amber-800 text-xs font-bold transition-colors disabled:opacity-60"
          >
            Unpublish Event
          </button>
        )}

        <button
          type="button"
          disabled={saving}
          onClick={() => submitWithStatus("published")}
          className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#C23E73] hover:bg-[#86396E] text-white text-xs font-bold transition-colors shadow-sm disabled:opacity-60"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
          <span>{mode === "create" ? "Publish Event" : "Save & Keep Published"}</span>
        </button>
      </div>
    </form>
  );
}
