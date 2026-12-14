"use client";

import Link from "next/link";
import { useState } from "react";
import { motion } from "framer-motion";
import { ArrowLeft, Mail } from "lucide-react";
import { AuthGlassCard } from "@/components/auth/AuthGlassCard";
import { AuthField } from "@/components/auth/AuthField";
import { AuthSubmitButton } from "@/components/auth/AuthSubmitButton";
import { LoginLiveOrbs } from "@/components/auth/LoginLiveOrbs";
import { cn } from "@/lib/utils";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setMessage(null);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) {
        setError(data.error ?? "Something went wrong.");
        return;
      }
      setMessage(
        data.message ??
          "If an account exists for that email, we sent a password reset link.",
      );
    } catch {
      setError("Network error. Try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <AuthGlassCard
        theme="light"
        footer={
          <p className="text-slate-500">
            Remembered it?{" "}
            <Link
              href="/login"
              className="font-semibold text-indigo-600 transition hover:text-indigo-800"
            >
              Sign in
            </Link>
          </p>
        }
      >
        <div className="mb-6 flex flex-col items-center text-center">
          <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-md">
            <Mail className="h-6 w-6" strokeWidth={2.25} />
          </span>
          <h2 className="text-xl font-bold tracking-tight text-slate-900">
            Reset your password
          </h2>
          <p className="mt-2 max-w-[16rem] text-[13px] leading-snug text-slate-500">
            Enter the email on your account. We&apos;ll send a secure link to
            choose a new password.
          </p>
        </div>

        <form onSubmit={onSubmit} className="flex flex-col gap-5">
          <AuthField
            id="email"
            label="Email"
            type="email"
            placeholder="Email"
            value={email}
            onChange={setEmail}
            required
            autoComplete="email"
            icon={Mail}
            variant="underline"
            tone="light"
            delay={0.08}
          />

          {error ? (
            <motion.p
              role="alert"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-center text-xs text-rose-700"
            >
              {error}
            </motion.p>
          ) : null}

          {message ? (
            <motion.p
              role="status"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-2.5 text-center text-xs leading-relaxed text-indigo-900"
            >
              {message}
            </motion.p>
          ) : null}

          <div className="flex flex-col items-center gap-3 pt-1">
            <AuthSubmitButton
              loading={loading}
              variant="pill"
              tone="light"
              disabled={loading}
            >
              Send reset link
            </AuthSubmitButton>
            <Link
              href="/login"
              className={cn(
                "inline-flex items-center gap-1.5 text-[13px] font-medium text-slate-500",
                "transition hover:text-indigo-600",
              )}
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to login
            </Link>
          </div>
        </form>
      </AuthGlassCard>
      <LoginLiveOrbs />
    </div>
  );
}