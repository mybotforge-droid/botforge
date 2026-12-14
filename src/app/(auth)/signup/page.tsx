"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Key, MapPin, User } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { AuthField } from "@/components/auth/AuthField";
import { AuthSubmitButton } from "@/components/auth/AuthSubmitButton";
import {
  SignupForgeShell,
  SignupFormSection,
} from "@/components/auth/SignupForgeShell";
import { SignupLocationCombobox } from "@/components/auth/SignupLocationCombobox";
import type { PhLocation } from "@/lib/ph-locations";
import {
  SIGNUP_REF_LOCK_STORAGE_KEY,
  normalizeReferralCodeInput,
  referralCodeFromSearchParams,
  signupReferralErrorMessage,
} from "@/lib/referral-signup";
import { markPostLoginPricingPromo } from "@/lib/post-login-promo";

function SignupForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const fromUrl = referralCodeFromSearchParams(searchParams);
  const referralLocked = Boolean(fromUrl);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [referralCode, setReferralCode] = useState("");
  const [location, setLocation] = useState<PhLocation | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const referralValue = referralLocked ? fromUrl : referralCode;

  useEffect(() => {
    if (!fromUrl) return;
    try {
      sessionStorage.setItem(SIGNUP_REF_LOCK_STORAGE_KEY, fromUrl);
    } catch {
      /* private mode */
    }
  }, [fromUrl]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();

    const code = referralLocked
      ? fromUrl
      : normalizeReferralCodeInput(referralCode);

    if (
      referralLocked &&
      referralCode &&
      normalizeReferralCodeInput(referralCode) !== fromUrl
    ) {
      setError("Referral code cannot be changed from your invite link.");
      return;
    }

    if (!code) {
      setError("Enter your inviter's referral code to sign up.");
      return;
    }

    if (!location) {
      setError("Please select a city or municipality from the list.");
      return;
    }

    setLoading(true);
    setError(null);

    const check = await fetch("/api/auth/validate-referral", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code }),
    });
    if (!check.ok) {
      const body = (await check.json().catch(() => ({}))) as { error?: string };
      setLoading(false);
      setError(body.error ?? "Invalid referral code.");
      return;
    }

    const supabase = createClient();
    const { error: err } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          display_name: displayName.trim() || undefined,
          referral_code: code,
          city_municipality: location.city,
          province: location.province,
        },
      },
    });
    setLoading(false);
    if (err) {
      setError(signupReferralErrorMessage(err.message));
      return;
    }
    try {
      sessionStorage.removeItem(SIGNUP_REF_LOCK_STORAGE_KEY);
    } catch {
      /* ignore */
    }
    markPostLoginPricingPromo();
    router.push("/home");
    router.refresh();
  }

  return (
    <SignupForgeShell
      footer={
        <p>
          Already have an account?{" "}
          <Link
            href="/login"
            className="font-semibold text-indigo-600 transition hover:text-indigo-800"
          >
            Sign in
          </Link>
        </p>
      }
    >
      <form onSubmit={onSubmit} className="flex flex-col">
        <SignupFormSection icon={Key} title="Invite">
          <AuthField
            id="referral"
            label="Referral code"
            placeholder="Referral code"
            value={referralValue}
            onChange={(v) => setReferralCode(v.toUpperCase())}
            required
            readOnly={referralLocked}
            disabled={referralLocked}
            icon={Key}
            variant="underline"
            tone="light"
            delay={0.08}
            hint={
              referralLocked
                ? "Locked from your invite link."
                : "You need a valid code from an existing member."
            }
          />
        </SignupFormSection>

        <SignupFormSection icon={User} title="You">
          <AuthField
            id="displayName"
            label="Display name"
            placeholder="Display name"
            value={displayName}
            onChange={setDisplayName}
            autoComplete="name"
            icon={User}
            variant="underline"
            tone="light"
            delay={0.12}
          />
          <AuthField
            id="email"
            label="Email"
            type="email"
            placeholder="Email"
            value={email}
            onChange={setEmail}
            required
            autoComplete="email"
            variant="underline"
            tone="light"
            delay={0.16}
          />
          <AuthField
            id="password"
            label="Password"
            type="password"
            placeholder="Password"
            value={password}
            onChange={setPassword}
            required
            minLength={6}
            autoComplete="new-password"
            variant="underline"
            tone="light"
            delay={0.2}
          />
        </SignupFormSection>

        <SignupFormSection icon={MapPin} title="Base">
          <SignupLocationCombobox
            value={location}
            onChange={setLocation}
            required
            delay={0.24}
          />
        </SignupFormSection>

        {error && (
          <motion.p
            role="alert"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="mt-6 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-center text-xs text-rose-700"
          >
            {error}
          </motion.p>
        )}

        <div className="mt-8 flex justify-center">
          <AuthSubmitButton loading={loading} variant="pill" tone="light">
            Sign up
          </AuthSubmitButton>
        </div>
      </form>
    </SignupForgeShell>
  );
}

export default function SignupPage() {
  return (
    <Suspense fallback={<SignupForgeShell loading />}>
      <SignupForm />
    </Suspense>
  );
}