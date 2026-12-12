"use client";

import { useState } from "react";
import { CheckCircle2, Loader2, Send } from "lucide-react";

export function ContactFormClient() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [topic, setTopic] = useState("participant");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ticketRef, setTicketRef] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setTicketRef(null);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, topic, message }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Failed to send message");
      setTicketRef(json.ticketRef);
      setName("");
      setEmail("");
      setMessage("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to submit");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="hairline-card rounded-3xl p-6 sm:p-8 bg-white space-y-5">
      <h2 className="text-xl font-extrabold text-[#1D356D]">Send a Support Inquiry</h2>

      {ticketRef && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-start gap-2.5">
          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold">Inquiry Logged ({ticketRef})</p>
            <p className="mt-0.5">
              Thank you for contacting EVENTORA Operations. Your request has been recorded in
              the audit queue.
            </p>
          </div>
        </div>
      )}

      {error && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold text-[#1D356D] mb-1">Full Name</label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your name"
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#52366F]/20 bg-[#F7F6FB] text-sm focus:outline-none focus:ring-2 focus:ring-[#C23E73]"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#1D356D] mb-1">Email</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@university.edu"
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#52366F]/20 bg-[#F7F6FB] text-sm focus:outline-none focus:ring-2 focus:ring-[#C23E73]"
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold text-[#1D356D] mb-1">Inquiry Topic</label>
        <select
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          className="w-full px-3.5 py-2.5 rounded-xl border border-[#52366F]/20 bg-[#F7F6FB] text-sm focus:outline-none focus:ring-2 focus:ring-[#C23E73]"
        >
          <option value="participant">Participant Support & Tickets</option>
          <option value="organiser">Organiser Onboarding & Check-In</option>
          <option value="technical">Technical & Supabase Integration</option>
          <option value="partnership">Campus / Network Partnership</option>
        </select>
      </div>

      <div>
        <label className="block text-xs font-semibold text-[#1D356D] mb-1">Message</label>
        <textarea
          rows={4}
          required
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="How can our team help?"
          className="w-full px-3.5 py-2.5 rounded-xl border border-[#52366F]/20 bg-[#F7F6FB] text-sm focus:outline-none focus:ring-2 focus:ring-[#C23E73]"
        />
      </div>

      <button
        type="submit"
        disabled={loading}
        className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#C23E73] hover:bg-[#86396E] text-white text-sm font-bold transition-colors disabled:opacity-60"
      >
        {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
        <span>Submit Inquiry</span>
      </button>
    </form>
  );
}
