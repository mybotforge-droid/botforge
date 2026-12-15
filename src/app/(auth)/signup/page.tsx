import type { Metadata } from "next";
import { Suspense } from "react";
import { SignupForgeShell } from "@/components/auth/SignupForgeShell";
import { buildSignupInviteMetadata } from "@/lib/referral-share-metadata";
import {
  normalizeReferralCodeInput,
  referralCodeExists,
} from "@/lib/referral-signup";
import { SignupForm } from "./signup-form";

type PageProps = {
  searchParams: Promise<{ ref?: string; referral?: string }>;
};

export async function generateMetadata({ searchParams }: PageProps): Promise<Metadata> {
  const sp = await searchParams;
  const raw = sp.ref ?? sp.referral ?? "";
  const code = normalizeReferralCodeInput(raw);
  if (!code) return buildSignupInviteMetadata({ referralCode: null });
  const valid = await referralCodeExists(code);
  return buildSignupInviteMetadata({ referralCode: valid ? code : null });
}

export default function SignupPage() {
  return (
    <Suspense fallback={<SignupForgeShell loading />}>
      <SignupForm />
    </Suspense>
  );
}