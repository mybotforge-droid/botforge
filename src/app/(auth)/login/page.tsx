"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import { Check, Lock, Mail } from "lucide-react";
import { AuthGlassCard } from "@/components/auth/AuthGlassCard";
import { AuthField } from "@/components/auth/AuthField";
import { AuthSubmitButton } from "@/components/auth/AuthSubmitButton";
import { LoginLiveOrbs } from "@/components/auth/LoginLiveOrbs";
import { TurnstileWidget } from "@/components/auth/TurnstileWidget";
import { markPostLoginPricingPromo } from "@/lib/post-login-promo";

const REMEMBER_KEY = "mintagent:remember-email";
const turnstileSiteKey =
  process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim() || "";

function LoginForm() {
  const router = useRouter();
  const search = useSearchParams();
  const next = search.get("next") || "/home";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const resetTurnstileRef = useRef<(() => void) | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const turnstileRequired = Boolean(turnstileSiteKey);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(REMEMBER_KEY);
      if (saved) {
        setEmail(saved);
        setRemember(true);
      }
    } catch {
      /* ignore */
    }
  }, []);

  const onTurnstileToken = useCallback((token: string | null) => {
    setTurnstileToken(token);
  }, []);

  const onTurnstileReady = useCallback((reset: () => void) => {
    resetTurnstileRef.current = reset;
  }, []);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (turnstileRequired && !turnstileToken) {
      setError("Complete the security check before signing in.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      if (remember) {
        localStorage.setItem(REMEMBER_KEY, email);
      } else {
        localStorage.removeItem(REMEMBER_KEY);
      }
    } catch {
      /* ignore */
    }
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email,
        password,
        turnstileToken: turnstileToken ?? undefined,
      }),
    });
    const json = (await res.json()) as { error?: string };
    setLoading(false);
    if (!res.ok) {
      setError(json.error ?? "Could not sign in");
      resetTurnstileRef.current?.();
      return;
    }
    markPostLoginPricingPromo();
    router.push(next);
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="relative flex flex-col gap-7">
      <AuthField
        id="email"
        label="Email ID"
        type="email"
        placeholder="Email ID"
        value={email}
        onChange={setEmail}
        required
        autoComplete="email"
        icon={Mail}
        variant="underline"
        tone="light"
        delay={0.1}
      />
      <AuthField
        id="password"
        label="Password"
        type="password"
        placeholder="Password"
        value={password}
        onChange={setPassword}
        required
        autoComplete="current-password"
        icon={Lock}
        variant="underline"
        tone="light"
        delay={0.15}
      />

      <div className="flex items-center justify-between gap-3 text-sm">
        <label className="flex cursor-pointer items-center gap-2 text-slate-700">
          <span
            className={`flex h-4 w-4 items-center justify-center rounded-[3px] border ${
              remember ? "border-indigo-500 bg-indigo-50" : "border-slate-300"
            }`}
          >
            <input
              type="checkbox"
              className="sr-only"
              checked={remember}
              onChange={(e) => setRemember(e.target.checked)}
            />
            {remember ? <Check className="h-3 w-3 text-indigo-600" strokeWidth={3} /> : null}
          </span>
          <span className="text-[13px]">Remember me</span>
        </label>
        <Link
          href="/forgot-password"
          className="cursor-pointer text-[13px] italic text-slate-600 underline-offset-2 transition hover:text-indigo-600 hover:underline"
        >
          Forgot Password?
        </Link>
      </div>

      {turnstileRequired && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="flex justify-center"
        >
          <TurnstileWidget
            siteKey={turnstileSiteKey}
            onToken={onTurnstileToken}
            onReady={onTurnstileReady}
          />
        </motion.div>
      )}

      {error && (
        <motion.p
          key={error}
          role="alert"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-center text-xs text-rose-700"
        >
          {error}
        </motion.p>
      )}

      <div className="flex justify-center pt-1">
        <AuthSubmitButton
          loading={loading}
          disabled={turnstileRequired && !turnstileToken}
          variant="pill"
          tone="light"
        >
          Login
        </AuthSubmitButton>
      </div>
    </form>
  );
}

function SignupLinkFromInvite() {
  const search = useSearchParams();
  const ref = search.get("ref") ?? search.get("referral") ?? "";
  const href = ref.trim()
    ? `/signup?ref=${encodeURIComponent(ref.trim())}`
    : "/signup";

  return (
    <Link
      href={href}
      className="font-semibold text-indigo-600 transition hover:text-indigo-800"
    >
      Signup
    </Link>
  );
}

export default function LoginPage() {
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <AuthGlassCard
        theme="light"
        footer={
          <p className="text-slate-500">
            Don&apos;t have an account?{" "}
            <Suspense fallback={<span className="font-semibold text-indigo-600">Signup</span>}>
              <SignupLinkFromInvite />
            </Suspense>
          </p>
        }
      >
        <Suspense fallback={<p className="text-center text-slate-400">Loading…</p>}>
          <LoginForm />
        </Suspense>
      </AuthGlassCard>
      <LoginLiveOrbs />
    </div>
  );
}