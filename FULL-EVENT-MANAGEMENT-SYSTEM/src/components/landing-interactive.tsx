"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Bell,
  CheckCircle2,
  ClipboardCheck,
  QrCode,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { cn } from "@/lib/utils";

const SMARTFLOW_NODES = [
  {
    id: "capacity",
    step: "01",
    title: "Smart Capacity Guard",
    badge: "Server-Locked",
    summary:
      "Every seat allocation executes inside a serialized database transaction. If 100/100 seats are occupied, overbooking is mathematically impossible.",
    metric: "0 Overbooks",
  },
  {
    id: "waitlist",
    step: "02",
    title: "Intelligent FIFO Waitlist",
    badge: "Auto-Promote",
    summary:
      "When a confirmed attendee cancels, SmartFlow atomically promotes the earliest waitlisted participant, activates their QR pass, and sends an in-app alert.",
    metric: "< 50ms Promotion",
  },
  {
    id: "smartpass",
    step: "03",
    title: "QR SmartPass Issuance",
    badge: "Zero-PII Token",
    summary:
      "Confirmed attendees receive an unguessable opaque ticket code (EVT-XXXX-...) encoded into a scannable QR pass—zero personal data exposed inside the QR.",
    metric: "128-bit Opaque ID",
  },
  {
    id: "pulse",
    step: "04",
    title: "Live Attendance Pulse",
    badge: "Duplicate-Safe",
    summary:
      "Organisers verify QR SmartPasses at the door with real-time metrics and server guards blocking duplicate scans, cancelled passes, and foreign-event tickets.",
    metric: "100% Verified",
  },
];

export function SmartFlowInteractiveRail() {
  const [activeId, setActiveId] = useState("capacity");
  const current = SMARTFLOW_NODES.find((n) => n.id === activeId) ?? SMARTFLOW_NODES[0];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
      <div className="lg:col-span-5 space-y-2.5">
        {SMARTFLOW_NODES.map((node) => {
          const isActive = node.id === activeId;
          return (
            <button
              key={node.id}
              type="button"
              onClick={() => setActiveId(node.id)}
              className={cn(
                "w-full text-left p-4 rounded-2xl border transition-all flex items-center justify-between gap-4",
                isActive
                  ? "vignette-ticket text-white border-transparent shadow-md"
                  : "bg-white border-[#52366F]/15 hover:border-[#86396E]/40 text-[#141D38]"
              )}
            >
              <div className="flex items-center gap-3.5">
                <span
                  className={cn(
                    "font-mono text-xs font-bold px-2.5 py-1 rounded-lg",
                    isActive ? "bg-white/15 text-[#F4A8C7]" : "bg-[#52366F]/10 text-[#52366F]"
                  )}
                >
                  {node.step}
                </span>
                <div>
                  <p className="text-sm font-bold">{node.title}</p>
                  <p
                    className={cn(
                      "text-xs mt-0.5",
                      isActive ? "text-white/75" : "text-[#585C75]"
                    )}
                  >
                    {node.badge}
                  </p>
                </div>
              </div>
              <ArrowRight
                className={cn(
                  "w-4 h-4 shrink-0 transition-transform",
                  isActive ? "translate-x-0.5 text-[#F4A8C7]" : "text-[#585C75]"
                )}
              />
            </button>
          );
        })}
      </div>

      <div className="lg:col-span-7 hairline-card rounded-3xl p-7 flex flex-col justify-between bg-white">
        <div>
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#C23E73]/12 text-[#C23E73] text-xs font-bold">
              <Sparkles className="w-3.5 h-3.5" />
              EVENTORA SmartFlow · Stage {current.step}
            </span>
            <span className="font-mono text-xs font-semibold px-3 py-1 rounded-full bg-[#1D356D]/8 text-[#1D356D]">
              {current.metric}
            </span>
          </div>

          <h3 className="text-2xl font-extrabold text-[#1D356D] mt-5">{current.title}</h3>
          <p className="text-sm text-[#585C75] mt-3 leading-relaxed">{current.summary}</p>
        </div>

        <div className="mt-8 pt-6 border-t border-[#52366F]/12 grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="p-3 rounded-xl bg-[#F7F6FB]">
            <p className="text-[11px] text-[#585C75]">Duplicate Guard</p>
            <p className="text-xs font-bold text-[#1D356D] mt-1">Unique DB Index</p>
          </div>
          <div className="p-3 rounded-xl bg-[#F7F6FB]">
            <p className="text-[11px] text-[#585C75]">Seat Locking</p>
            <p className="text-xs font-bold text-[#52366F] mt-1">FOR UPDATE Lock</p>
          </div>
          <div className="p-3 rounded-xl bg-[#F7F6FB]">
            <p className="text-[11px] text-[#585C75]">Pass Integrity</p>
            <p className="text-xs font-bold text-[#86396E] mt-1">Opaque Code</p>
          </div>
          <div className="p-3 rounded-xl bg-[#F7F6FB]">
            <p className="text-[11px] text-[#585C75]">Audit Trail</p>
            <p className="text-xs font-bold text-[#C23E73] mt-1">Logged Every Action</p>
          </div>
        </div>
      </div>
    </div>
  );
}

export function PersonaPerspectiveSwitcher() {
  const [persona, setPersona] = useState<"participant" | "organiser">("participant");

  const participantItems = [
    {
      icon: QrCode,
      title: "Instant QR SmartPass Wallet",
      desc: "Every confirmed seat mints a verifiable digital pass you can pull up in seconds.",
    },
    {
      icon: Bell,
      title: "Automated Waitlist & Announcements",
      desc: "Get notified inside the app the instant a seat opens up or an organiser posts schedule updates.",
    },
    {
      icon: CheckCircle2,
      title: "Zero-Friction Status Tracking",
      desc: "Know whether you are Confirmed, Waitlisted, Pending Approval, or Attended across all events.",
    },
  ];

  const organiserItems = [
    {
      icon: Users,
      title: "Scoped Registration Operations",
      desc: "Approve, reject, filter, and export formula-safe CSV rosters exclusively for events you own.",
    },
    {
      icon: ClipboardCheck,
      title: "Live Attendance Pulse Scanner",
      desc: "Verify opaque QR codes on-site while blocking duplicate scans and cancelled passes.",
    },
    {
      icon: ShieldCheck,
      title: "Deterministic Event Health",
      desc: "Monitor fill velocity, seat utilization, and deadlines from real registration counts.",
    },
  ];

  const items = persona === "participant" ? participantItems : organiserItems;

  return (
    <div className="hairline-card rounded-3xl p-6 sm:p-8 bg-white">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#52366F]/12">
        <div>
          <span className="text-xs font-bold uppercase tracking-[0.16em] text-[#86396E]">
            Dual-Sided Ecosystem
          </span>
          <h3 className="text-2xl font-extrabold text-[#1D356D] mt-1">
            Designed around how each side actually works
          </h3>
        </div>

        <div className="inline-flex p-1 rounded-xl bg-[#F7F6FB] border border-[#52366F]/15 self-start">
          <button
            type="button"
            onClick={() => setPersona("participant")}
            className={cn(
              "px-4 py-2 rounded-lg text-xs font-bold transition-colors",
              persona === "participant"
                ? "bg-[#1D356D] text-white shadow-sm"
                : "text-[#585C75] hover:text-[#1D356D]"
            )}
          >
            For Participants
          </button>
          <button
            type="button"
            onClick={() => setPersona("organiser")}
            className={cn(
              "px-4 py-2 rounded-lg text-xs font-bold transition-colors",
              persona === "organiser"
                ? "bg-[#C23E73] text-white shadow-sm"
                : "text-[#585C75] hover:text-[#1D356D]"
            )}
          >
            For Organisers
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-6">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.title}
              className="p-5 rounded-2xl bg-[#F7F6FB] border border-[#52366F]/10 flex flex-col gap-3"
            >
              <div
                className={cn(
                  "w-10 h-10 rounded-xl flex items-center justify-center text-white",
                  persona === "participant" ? "bg-[#1D356D]" : "bg-[#C23E73]"
                )}
              >
                <Icon className="w-5 h-5" />
              </div>
              <h4 className="text-base font-bold text-[#141D38]">{item.title}</h4>
              <p className="text-xs text-[#585C75] leading-relaxed">{item.desc}</p>
            </div>
          );
        })}
      </div>

      <div className="mt-6 flex justify-end">
        <Link
          href={persona === "participant" ? "/events" : "/organiser"}
          className="inline-flex items-center gap-1.5 text-sm font-bold text-[#1D356D] hover:text-[#C23E73]"
        >
          <span>
            {persona === "participant"
              ? "Browse live events as a Participant"
              : "Open Organiser Mission Control"}
          </span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </div>
  );
}
