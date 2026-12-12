import { HelpCircle, Mail, ShieldCheck, Terminal } from "lucide-react";
import { ContactFormClient } from "@/components/contact-form-client";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function ContactPage() {
  const user = await getCurrentUser();

  const faqs = [
    {
      q: "How does SmartFlow waitlist promotion work?",
      a: "When an event hits 100% capacity, new registrations enter the waitlist in FIFO order. If any confirmed participant cancels, SmartFlow atomically promotes the #1 waitlisted participant, issues their QR SmartPass, and sends an in-app notification.",
    },
    {
      q: "What data is stored inside a QR SmartPass?",
      a: "Only an unguessable opaque ticket identifier (e.g. EVT-A84F-92C1-7B0E-31D4). No emails, phone numbers, or personal details are encoded inside the QR code.",
    },
    {
      q: "How does EVENTORA persist event and registration data?",
      a: "By default EVENTORA persists to a local transactional SQLite database (data/eventora.db) with ACID row locking. For cloud deployments, configure Supabase PostgreSQL credentials in .env.local and run supabase/migrations/.",
    },
    {
      q: "How are event alerts and schedule updates delivered?",
      a: "Every registration, waitlist promotion, approval decision, and organiser announcement is delivered in real time through the in-app Notification Centre.",
    },
  ];

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader user={user} />

      <section className="vignette-canvas text-white py-12 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto">
          <span className="text-xs font-bold uppercase tracking-[0.16em] text-[#F4A8C7]">
            Help Centre & Support
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight mt-1">
            Contact & Operational Documentation
          </h1>
          <p className="text-sm text-white/80 max-w-2xl mt-2">
            Need help with registrations, organiser onboarding, or connecting your own
            Supabase database? Reach out or review the quick answers below.
          </p>
        </div>
      </section>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7">
          <ContactFormClient />
        </div>

        <div className="lg:col-span-5 space-y-5">
          <div className="hairline-card rounded-2xl p-6 bg-white space-y-4">
            <h3 className="text-base font-extrabold text-[#1D356D] inline-flex items-center gap-2">
              <HelpCircle className="w-4 h-4 text-[#C23E73]" />
              Frequently Asked Questions
            </h3>
            <div className="space-y-4">
              {faqs.map((item) => (
                <div key={item.q} className="pb-3 border-b border-[#52366F]/10 last:border-b-0 last:pb-0">
                  <p className="text-xs font-bold text-[#141D38]">{item.q}</p>
                  <p className="text-xs text-[#585C75] mt-1 leading-relaxed">{item.a}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl p-5 bg-[#1D356D] text-white space-y-2.5 text-xs">
            <div className="flex items-center gap-2 font-bold">
              <Terminal className="w-4 h-4 text-[#F4A8C7]" />
              <span>Operations Desk</span>
            </div>
            <p className="text-white/80 inline-flex items-center gap-2">
              <Mail className="w-3.5 h-3.5" />
              <span>operations@eventora.app</span>
            </p>
            <p className="text-white/75 inline-flex items-center gap-2">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Security & RLS Verified Architecture</span>
            </p>
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
