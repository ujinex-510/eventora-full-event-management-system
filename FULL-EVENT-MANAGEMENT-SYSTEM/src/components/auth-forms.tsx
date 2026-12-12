"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowRight,
  CheckCircle2,
  Loader2,
  QrCode,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

function GoogleIcon() {
  return (
    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.3 0 6.08-1.09 8.1-2.96l-3.88-3.05c-1.09.73-2.48 1.16-4.22 1.16-3.24 0-5.99-2.19-6.97-5.14H1.03v3.14C3.04 21.14 7.21 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.03 14.01c-.25-.73-.39-1.51-.39-2.31s.14-1.58.39-2.31V6.25H1.03C.37 7.56 0 9.03 0 11.7s.37 4.14 1.03 5.45l4-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.8 0 3.41.62 4.68 1.84l3.51-3.51C18.07 1.19 15.3 0 12 0 7.21 0 3.04 2.86 1.03 6.25l4 3.14c.98-2.95 3.73-5.14 6.97-5.14Z"
      />
    </svg>
  );
}

export function LoginClient({
  googleConfigured = false,
}: {
  googleConfigured?: boolean;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTarget = searchParams.get("redirect");
  const oauthError = searchParams.get("error");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(oauthError);

  const navigateByRole = (role: string) => {
    if (redirectTarget && redirectTarget.startsWith("/")) {
      router.push(redirectTarget);
    } else if (role === "admin") {
      router.push("/admin");
    } else if (role === "organiser") {
      router.push("/organiser");
    } else {
      router.push("/dashboard");
    }
    router.refresh();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Invalid email or password");
      navigateByRole(json.user?.role ?? "participant");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed");
    } finally {
      setLoading(false);
    }
  };

  const googleHref = `/api/auth/google?intent=login${
    redirectTarget ? `&redirect=${encodeURIComponent(redirectTarget)}` : ""
  }`;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
      {/* Left Sign-In Form */}
      <div className="lg:col-span-6 hairline-card rounded-3xl p-7 sm:p-9 bg-white flex flex-col justify-between">
        <div className="space-y-6">
          <div>
            <span className="text-xs font-bold uppercase tracking-[0.16em] text-[#86396E]">
              Secure Authentication
            </span>
            <h1 className="text-3xl font-extrabold text-[#1D356D] mt-1">
              Sign in to EVENTORA
            </h1>
            <p className="text-sm text-[#585C75] mt-1.5">
              Access your QR SmartPass wallet, organiser studio, or administration console.
            </p>
          </div>

          {error && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700 leading-relaxed">
              {error}
            </div>
          )}

          {/* Google OAuth Button */}
          <div className="space-y-2">
            <a
              href={googleHref}
              className="w-full py-3 px-4 rounded-xl border border-[#52366F]/25 bg-white hover:bg-[#F7F6FB] text-[#141D38] font-bold text-sm transition-colors inline-flex items-center justify-center gap-2.5 shadow-sm"
            >
              <GoogleIcon />
              <span>Continue with Google</span>
            </a>
            {!googleConfigured && (
              <p className="text-[11px] text-[#585C75] text-center">
                Requires <code className="font-mono">GOOGLE_CLIENT_ID</code> &amp;{" "}
                <code className="font-mono">GOOGLE_CLIENT_SECRET</code> in{" "}
                <code className="font-mono">.env.local</code> (or Supabase Google Auth).
              </p>
            )}
          </div>

          <div className="relative flex items-center">
            <div className="flex-grow border-t border-[#52366F]/15" />
            <span className="shrink mx-3 text-[11px] font-semibold uppercase tracking-wider text-[#585C75]">
              or sign in with email
            </span>
            <div className="flex-grow border-t border-[#52366F]/15" />
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#1D356D] mb-1">
                Email Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@university.edu"
                className="w-full px-4 py-2.5 rounded-xl border border-[#52366F]/20 bg-[#F7F6FB] text-sm focus:outline-none focus:ring-2 focus:ring-[#C23E73]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1D356D] mb-1">
                Password
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-4 py-2.5 rounded-xl border border-[#52366F]/20 bg-[#F7F6FB] text-sm focus:outline-none focus:ring-2 focus:ring-[#C23E73]"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl bg-[#1D356D] hover:bg-[#52366F] text-white font-bold text-sm transition-colors inline-flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>Sign In</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        </div>

        <p className="text-xs text-[#585C75] mt-8 pt-5 border-t border-[#52366F]/10">
          Don&apos;t have an account yet?{" "}
          <Link href="/register" className="font-bold text-[#C23E73] hover:underline">
            Create a Participant or Organiser account →
          </Link>
        </p>
      </div>

      {/* Right Platform Overview Panel */}
      <div className="lg:col-span-6 vignette-canvas rounded-3xl p-7 sm:p-9 text-white flex flex-col justify-between space-y-6">
        <div className="space-y-3">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/12 border border-white/15 text-[11px] font-bold uppercase tracking-wider text-[#F4A8C7]">
            <Sparkles className="w-3.5 h-3.5" />
            EVENTORA SmartFlow Ecosystem
          </span>
          <h2 className="text-2xl font-extrabold leading-snug">
            One unified workspace for every campus, community, and conference event.
          </h2>
          <p className="text-xs text-white/80 leading-relaxed">
            Every account is persisted in our relational database with encrypted passwords,
            Google OAuth 2.0 support, signed HTTP-only sessions, and server-verified role
            permissions.
          </p>
        </div>

        <div className="space-y-3">
          {[
            {
              icon: QrCode,
              title: "Instant QR SmartPass Wallet",
              desc: "Confirmed seats mint opaque 128-bit verification passes immediately.",
            },
            {
              icon: CheckCircle2,
              title: "Automated FIFO Waitlist Promotion",
              desc: "Cancellations automatically promote the next participant and activate their pass.",
            },
            {
              icon: ShieldCheck,
              title: "Scoped Organiser & Admin Controls",
              desc: "Organisers manage only events they own; Super Admins govern platform safety.",
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="p-4 rounded-2xl bg-white/10 border border-white/15 flex items-start gap-3.5"
              >
                <div className="w-9 h-9 rounded-xl bg-[#C23E73] flex items-center justify-center shrink-0">
                  <Icon className="w-4 h-4 text-white" />
                </div>
                <div>
                  <p className="text-sm font-bold">{item.title}</p>
                  <p className="text-xs text-white/75 mt-0.5 leading-relaxed">{item.desc}</p>
                </div>
              </div>
            );
          })}
        </div>

        <div className="pt-4 border-t border-white/15 flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs text-white/75">Ready to join or host an event?</span>
          <Link
            href="/register"
            className="px-4 py-2 rounded-xl bg-white text-[#1D356D] hover:bg-[#F4A8C7] text-xs font-bold transition-colors"
          >
            Get Started Free →
          </Link>
        </div>
      </div>
    </div>
  );
}

export function RegisterClient({
  defaultRole = "participant",
  googleConfigured = false,
}: {
  defaultRole?: "participant" | "organiser";
  googleConfigured?: boolean;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const oauthError = searchParams.get("error");

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"participant" | "organiser">(defaultRole);
  const [organization, setOrganization] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(oauthError);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: fullName,
          email,
          password,
          role,
          organization,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Signup failed");
      router.push(role === "organiser" ? "/organiser" : "/dashboard");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create account");
    } finally {
      setLoading(false);
    }
  };

  const googleSignupHref = `/api/auth/google?intent=register&role=${encodeURIComponent(role)}`;

  return (
    <div className="max-w-xl mx-auto hairline-card rounded-3xl p-7 sm:p-9 bg-white space-y-6">
      <div>
        <span className="text-xs font-bold uppercase tracking-[0.16em] text-[#86396E]">
          Join EVENTORA
        </span>
        <h1 className="text-3xl font-extrabold text-[#1D356D] mt-1">Create Your Account</h1>
        <p className="text-sm text-[#585C75] mt-1">
          Select your role first—you can sign up with Google or with email &amp; password.
        </p>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700 leading-relaxed">
          {error}
        </div>
      )}

      {/* Role Picker (applies to both Google signup and Email signup) */}
      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => setRole("participant")}
          className={`p-3.5 rounded-xl border text-left transition-all ${
            role === "participant"
              ? "border-[#1D356D] bg-[#1D356D]/6 ring-2 ring-[#1D356D]"
              : "border-[#52366F]/20 bg-[#F7F6FB]"
          }`}
        >
          <p className="text-xs font-extrabold text-[#1D356D]">Participant</p>
          <p className="text-[11px] text-[#585C75] mt-0.5">
            Discover events &amp; manage QR SmartPasses
          </p>
        </button>
        <button
          type="button"
          onClick={() => setRole("organiser")}
          className={`p-3.5 rounded-xl border text-left transition-all ${
            role === "organiser"
              ? "border-[#C23E73] bg-[#C23E73]/8 ring-2 ring-[#C23E73]"
              : "border-[#52366F]/20 bg-[#F7F6FB]"
          }`}
        >
          <p className="text-xs font-extrabold text-[#C23E73]">Event Organiser</p>
          <p className="text-[11px] text-[#585C75] mt-0.5">
            Publish events, waitlists &amp; check-ins
          </p>
        </button>
      </div>

      {/* Sign up with Google */}
      <div className="space-y-2">
        <a
          href={googleSignupHref}
          className="w-full py-3 px-4 rounded-xl border border-[#52366F]/25 bg-white hover:bg-[#F7F6FB] text-[#141D38] font-bold text-sm transition-colors inline-flex items-center justify-center gap-2.5 shadow-sm"
        >
          <GoogleIcon />
          <span>
            Sign up with Google as{" "}
            <span className="capitalize">{role}</span>
          </span>
        </a>
        {!googleConfigured && (
          <p className="text-[11px] text-[#585C75] text-center">
            Requires <code className="font-mono">GOOGLE_CLIENT_ID</code> &amp;{" "}
            <code className="font-mono">GOOGLE_CLIENT_SECRET</code> in{" "}
            <code className="font-mono">.env.local</code> (or Supabase Google Auth).
          </p>
        )}
      </div>

      <div className="relative flex items-center">
        <div className="flex-grow border-t border-[#52366F]/15" />
        <span className="shrink mx-3 text-[11px] font-semibold uppercase tracking-wider text-[#585C75]">
          or register with email
        </span>
        <div className="flex-grow border-t border-[#52366F]/15" />
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-semibold text-[#1D356D] mb-1">Full Name</label>
          <input
            type="text"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Alex Rivera"
            className="w-full px-4 py-2.5 rounded-xl border border-[#52366F]/20 bg-[#F7F6FB] text-sm focus:outline-none focus:ring-2 focus:ring-[#C23E73]"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#1D356D] mb-1">Email Address</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="alex@university.edu"
            className="w-full px-4 py-2.5 rounded-xl border border-[#52366F]/20 bg-[#F7F6FB] text-sm focus:outline-none focus:ring-2 focus:ring-[#C23E73]"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#1D356D] mb-1">
            College / Club / Organization
          </label>
          <input
            type="text"
            value={organization}
            onChange={(e) => setOrganization(e.target.value)}
            placeholder="Optional"
            className="w-full px-4 py-2.5 rounded-xl border border-[#52366F]/20 bg-[#F7F6FB] text-sm focus:outline-none focus:ring-2 focus:ring-[#C23E73]"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#1D356D] mb-1">
            Password (min 8 characters)
          </label>
          <input
            type="password"
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            className="w-full px-4 py-2.5 rounded-xl border border-[#52366F]/20 bg-[#F7F6FB] text-sm focus:outline-none focus:ring-2 focus:ring-[#C23E73]"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full py-3 rounded-xl bg-[#C23E73] hover:bg-[#86396E] text-white font-bold text-sm transition-colors inline-flex items-center justify-center gap-2 disabled:opacity-60"
        >
          {loading && <Loader2 className="w-4 h-4 animate-spin" />}
          <span>Create Account</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </form>

      <p className="text-xs text-[#585C75] pt-4 border-t border-[#52366F]/10">
        Already have an account?{" "}
        <Link href="/login" className="font-bold text-[#1D356D] hover:underline">
          Sign in →
        </Link>
      </p>
    </div>
  );
}
