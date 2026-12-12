"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Loader2, Save } from "lucide-react";
import type { Profile } from "@/lib/types";

export function ProfileFormClient({ profile }: { profile: Profile }) {
  const router = useRouter();
  const [fullName, setFullName] = useState(profile.full_name);
  const [organization, setOrganization] = useState(profile.organization ?? "");
  const [bio, setBio] = useState(profile.bio ?? "");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    setError(null);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: fullName,
          organization,
          bio,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Update failed");
      setSaved(true);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save profile");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="max-w-2xl hairline-card rounded-3xl p-6 sm:p-8 bg-white space-y-5"
    >
      <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#52366F]/10">
        <div>
          <h1 className="text-2xl font-extrabold text-[#1D356D]">Account Profile</h1>
          <p className="text-xs text-[#585C75] mt-0.5">
            Role changes are governed strictly on the server by Super Admins.
          </p>
        </div>
        <span className="px-3 py-1 rounded-full text-xs font-bold uppercase bg-[#1D356D] text-white">
          {profile.role}
        </span>
      </div>

      {saved && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800 inline-flex items-center gap-2 w-full">
          <CheckCircle2 className="w-4 h-4" />
          <span>Profile updated cleanly.</span>
        </div>
      )}
      {error && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
          {error}
        </div>
      )}

      <div>
        <label className="block text-xs font-semibold text-[#1D356D] mb-1">Email</label>
        <input
          type="email"
          disabled
          value={profile.email}
          className="w-full px-4 py-2.5 rounded-xl border border-[#52366F]/15 bg-slate-100 text-sm text-slate-600 cursor-not-allowed"
        />
      </div>

      <div>
        <label className="block text-xs font-semibold text-[#1D356D] mb-1">Full Name</label>
        <input
          type="text"
          required
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          className="w-full px-4 py-2.5 rounded-xl border border-[#52366F]/20 bg-[#F7F6FB] text-sm focus:outline-none focus:ring-2 focus:ring-[#C23E73]"
        />
      </div>

      <div>
        <label className="block text-xs font-semibold text-[#1D356D] mb-1">
          Organization / University
        </label>
        <input
          type="text"
          value={organization}
          onChange={(e) => setOrganization(e.target.value)}
          className="w-full px-4 py-2.5 rounded-xl border border-[#52366F]/20 bg-[#F7F6FB] text-sm focus:outline-none focus:ring-2 focus:ring-[#C23E73]"
        />
      </div>

      <div>
        <label className="block text-xs font-semibold text-[#1D356D] mb-1">Short Bio</label>
        <textarea
          rows={3}
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          className="w-full px-4 py-2.5 rounded-xl border border-[#52366F]/20 bg-[#F7F6FB] text-sm focus:outline-none focus:ring-2 focus:ring-[#C23E73]"
        />
      </div>

      <button
        type="submit"
        disabled={saving}
        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#C23E73] hover:bg-[#86396E] text-white text-sm font-bold transition-colors disabled:opacity-60"
      >
        {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
        <span>Save Profile</span>
      </button>
    </form>
  );
}
