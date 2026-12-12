"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Search, Shield } from "lucide-react";
import type { Profile, UserRole } from "@/lib/types";
import { formatShortDate } from "@/lib/utils";

export function AdminUsersClient({
  profiles,
  currentAdminId,
}: {
  profiles: Profile[];
  currentAdminId: string;
}) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const filtered = profiles.filter((p) => {
    if (roleFilter !== "all" && p.role !== roleFilter) return false;
    if (
      q.trim() &&
      !(
        p.full_name.toLowerCase().includes(q.toLowerCase()) ||
        p.email.toLowerCase().includes(q.toLowerCase())
      )
    ) {
      return false;
    }
    return true;
  });

  const changeRole = async (userId: string, role: UserRole) => {
    setBusyId(userId);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, role }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Role update failed");
      setFeedback(`Updated role for ${json.profile.full_name} to ${role}.`);
      router.refresh();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : "Failed to update role");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-[#1D356D] inline-flex items-center gap-2">
          <Shield className="w-5 h-5 text-[#C23E73]" />
          User & Role Management
        </h1>
        <p className="text-xs text-[#585C75] mt-0.5">
          Server-enforced role governance across Participants, Organisers, and Super Admins.
        </p>
      </div>

      {feedback && (
        <div className="p-3.5 rounded-xl bg-[#1D356D]/8 border border-[#1D356D]/20 text-xs font-semibold text-[#1D356D]">
          {feedback}
        </div>
      )}

      <div className="hairline-card rounded-2xl p-4 bg-white grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="sm:col-span-2 relative">
          <Search className="w-4 h-4 text-[#585C75] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search users by name or email..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#52366F]/20 bg-[#F7F6FB] text-xs"
          />
        </div>
        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="px-3 py-2 rounded-xl border border-[#52366F]/20 bg-[#F7F6FB] text-xs"
        >
          <option value="all">All Roles ({profiles.length})</option>
          <option value="participant">Participant</option>
          <option value="organiser">Organiser</option>
          <option value="admin">Super Admin</option>
        </select>
      </div>

      <div className="hairline-card rounded-2xl bg-white overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-[#F7F6FB] border-b border-[#52366F]/12 text-[#1D356D]">
            <tr>
              <th className="py-3.5 px-4 font-bold">Full Name</th>
              <th className="py-3.5 px-4 font-bold">Email</th>
              <th className="py-3.5 px-4 font-bold">Organization</th>
              <th className="py-3.5 px-4 font-bold">Joined</th>
              <th className="py-3.5 px-4 font-bold">Role</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#52366F]/10">
            {filtered.map((p) => (
              <tr key={p.id}>
                <td className="py-3.5 px-4 font-bold text-[#141D38]">{p.full_name}</td>
                <td className="py-3.5 px-4 text-[#585C75]">{p.email}</td>
                <td className="py-3.5 px-4 text-[#585C75]">{p.organization || "—"}</td>
                <td className="py-3.5 px-4 font-mono text-[#585C75]">
                  {formatShortDate(p.created_at)}
                </td>
                <td className="py-3.5 px-4">
                  <select
                    value={p.role}
                    disabled={busyId === p.id || p.id === currentAdminId}
                    onChange={(e) => changeRole(p.id, e.target.value as UserRole)}
                    className="px-2.5 py-1.5 rounded-lg border border-[#52366F]/20 bg-[#F7F6FB] font-semibold text-[#1D356D] disabled:opacity-60"
                  >
                    <option value="participant">participant</option>
                    <option value="organiser">organiser</option>
                    <option value="admin">admin</option>
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
