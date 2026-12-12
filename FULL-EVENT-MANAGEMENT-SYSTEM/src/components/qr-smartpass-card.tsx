"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Calendar, CheckCircle2, Copy, MapPin, ShieldCheck } from "lucide-react";
import { formatEventDateRange } from "@/lib/utils";
import type { RegistrationStatus, TicketStatus } from "@/lib/types";

interface QrSmartPassCardProps {
  eventTitle: string;
  eventDateStart: string;
  eventDateEnd: string;
  venue: string;
  participantName: string;
  ticketCode: string;
  registrationStatus: RegistrationStatus;
  ticketStatus: TicketStatus;
}

export function QrSmartPassCard({
  eventTitle,
  eventDateStart,
  eventDateEnd,
  venue,
  participantName,
  ticketCode,
  registrationStatus,
  ticketStatus,
}: QrSmartPassCardProps) {
  const [qrDataUrl, setQrDataUrl] = useState<string>("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;
    // Encode ONLY the opaque, unguessable ticket identifier—never personal PII
    QRCode.toDataURL(ticketCode, {
      width: 220,
      margin: 1,
      color: { dark: "#1D356D", light: "#FFFFFF" },
      errorCorrectionLevel: "M",
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [ticketCode]);

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(ticketCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard blocked
    }
  };

  return (
    <div className="rounded-2xl overflow-hidden border border-[#52366F]/25 shadow-lg bg-white flex flex-col sm:flex-row">
      {/* Left Vignette Pass Body */}
      <div className="flex-1 vignette-ticket text-white p-6 flex flex-col justify-between relative">
        <div className="flex items-center justify-between gap-3">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] px-2.5 py-1 rounded-full bg-white/15 border border-white/20">
            <ShieldCheck className="w-3.5 h-3.5 text-[#F4A8C7]" />
            QR SmartPass
          </span>
          <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-white/15 capitalize">
            {registrationStatus} · {ticketStatus}
          </span>
        </div>

        <div className="my-5">
          <p className="text-xs uppercase tracking-widest text-white/70 font-medium">
            Admit One · Verified Entry
          </p>
          <h3 className="text-xl font-bold tracking-tight mt-1 leading-snug">
            {eventTitle}
          </h3>
          <p className="text-sm text-white/90 mt-2 font-medium">{participantName}</p>
        </div>

        <div className="space-y-1.5 text-xs text-white/80 pt-4 border-t border-white/15">
          <div className="flex items-center gap-2">
            <Calendar className="w-3.5 h-3.5 text-[#F4A8C7] shrink-0" />
            <span>{formatEventDateRange(eventDateStart, eventDateEnd)}</span>
          </div>
          <div className="flex items-center gap-2">
            <MapPin className="w-3.5 h-3.5 text-[#F4A8C7] shrink-0" />
            <span className="truncate">{venue}</span>
          </div>
        </div>
      </div>

      {/* Right Perforated QR Verification Stub */}
      <div className="sm:w-56 bg-[#FAF9FC] p-5 flex flex-col items-center justify-center border-t sm:border-t-0 sm:border-l border-dashed border-[#52366F]/30 relative">
        <div className="w-36 h-36 rounded-xl bg-white p-2 border border-[#52366F]/15 shadow-sm flex items-center justify-center">
          {qrDataUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={qrDataUrl}
              alt={`QR code for ${ticketCode}`}
              className="w-full h-full object-contain"
            />
          ) : (
            <div className="w-full h-full bg-slate-100 animate-pulse rounded-lg" />
          )}
        </div>

        <button
          type="button"
          onClick={copyCode}
          className="mt-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#1D356D]/8 hover:bg-[#1D356D]/14 text-[#1D356D] font-mono text-[11px] font-semibold transition-colors"
          title="Copy opaque ticket code"
        >
          <span>{ticketCode}</span>
          {copied ? (
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
          ) : (
            <Copy className="w-3.5 h-3.5 opacity-70" />
          )}
        </button>
        <span className="text-[10px] text-[#585C75] mt-1.5 text-center">
          Zero-PII opaque token
        </span>
      </div>
    </div>
  );
}
