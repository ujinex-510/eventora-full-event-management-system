"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Loader2, Save, Settings } from "lucide-react";
import type { PlatformSettings } from "@/lib/types";

export function AdminSettingsForm({ settings }: { settings: PlatformSettings }) {
  const router = useRouter();
  const [platformName, setPlatformName] = useState(settings.platform_name);
  const [maxCapacity, setMaxCapacity] = useState(settings.max_event_capacity);
  const [defaultWaitlist, setDefaultWaitlist] = useState(
    settings.default_waitlist_enabled
  );
  const [allowOrgSignup, setAllowOrgSignup] = useState(
    settings.allow_public_organiser_signup
  );
  const [maintenance, setMaintenance] = useState(settings.maintenance_mode);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    setError(null);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          platform_name: platformName,
          max_event_capacity: Number(maxCapacity),
          default_waitlist_enabled: defaultWaitlist,
          allow_public_organiser_signup: allowOrgSignup,
          maintenance_mode: maintenance,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Failed to update settings");
      setSaved(true);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save settings");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSave}
      className="hairline-card rounded-2xl p-6 bg-white space-y-4"
    >
      <div className="flex items-center gap-2">
        <Settings className="w-4 h-4 text-[#C23E73]" />
        <h2 className="text-base font-extrabold text-[#1D356D]">
          Platform-Level Settings
        </h2>
      </div>

      {saved && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800 inline-flex items-center gap-2 w-full">
          <CheckCircle2 className="w-4 h-4" />
          <span>Platform settings saved and logged.</span>
        </div>
      )}
      {error && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold text-[#1D356D] mb-1">
            Platform Brand Name
          </label>
          <input
            type="text"
            value={platformName}
            onChange={(e) => setPlatformName(e.target.value)}
            className="w-full px-3.5 py-2 rounded-xl border border-[#52366F]/20 bg-[#F7F6FB] text-xs"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#1D356D] mb-1">
            Global Max Capacity Per Event
          </label>
          <input
            type="number"
            min={10}
            max={50000}
            value={maxCapacity}
            onChange={(e) => setMaxCapacity(Number(e.target.value))}
            className="w-full px-3.5 py-2 rounded-xl border border-[#52366F]/20 bg-[#F7F6FB] text-xs font-mono"
          />
        </div>
      </div>

      <div className="space-y-2.5 text-xs">
        <label className="flex items-center gap-2.5 cursor-pointer">
          <input
            type="checkbox"
            checked={defaultWaitlist}
            onChange={(e) => setDefaultWaitlist(e.target.checked)}
            className="accent-[#C23E73]"
          />
          <span>Enable SmartFlow Waitlist by default for new events</span>
        </label>
        <label className="flex items-center gap-2.5 cursor-pointer">
          <input
            type="checkbox"
            checked={allowOrgSignup}
            onChange={(e) => setAllowOrgSignup(e.target.checked)}
            className="accent-[#1D356D]"
          />
          <span>Allow public Organiser role signups</span>
        </label>
        <label className="flex items-center gap-2.5 cursor-pointer">
          <input
            type="checkbox"
            checked={maintenance}
            onChange={(e) => setMaintenance(e.target.checked)}
            className="accent-rose-600"
          />
          <span>Enable platform maintenance banner</span>
        </label>
      </div>

      <button
        type="submit"
        disabled={saving}
        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1D356D] hover:bg-[#52366F] text-white text-xs font-bold disabled:opacity-60"
      >
        {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
        <span>Save Settings</span>
      </button>
    </form>
  );
}
