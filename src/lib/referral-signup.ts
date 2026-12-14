import { createAdminClient } from "@/lib/supabase/admin";
import { clampText } from "@/lib/security/input";

export const SIGNUP_REF_LOCK_STORAGE_KEY = "mintagent_signup_ref_lock";
export const LEGACY_SIGNUP_REF_LOCK_STORAGE_KEYS = [
  "reelsmint_signup_ref_lock",
  "tvpays_signup_ref_lock",
] as const;

/** @deprecated Use LEGACY_SIGNUP_REF_LOCK_STORAGE_KEYS */
export const LEGACY_SIGNUP_REF_LOCK_STORAGE_KEY = LEGACY_SIGNUP_REF_LOCK_STORAGE_KEYS[0];

const REFERRAL_CODE_MAX = 32;

export function normalizeReferralCodeInput(raw: string): string {
  return clampText(raw, REFERRAL_CODE_MAX).trim().toUpperCase();
}

export function referralCodeFromSearchParams(
  params: Pick<URLSearchParams, "get">,
): string {
  const fromUrl =
    params.get("ref") ?? params.get("referral") ?? "";
  return normalizeReferralCodeInput(fromUrl);
}

/** Returns true when the code matches an existing member's referral_code. */
export async function referralCodeExists(code: string): Promise<boolean> {
  const normalized = normalizeReferralCodeInput(code);
  if (!normalized) return false;

  const admin = createAdminClient();
  const { data, error } = await admin
    .from("profiles")
    .select("id")
    .eq("referral_code", normalized)
    .maybeSingle();

  if (error) return false;
  return Boolean(data?.id);
}

export function signupReferralErrorMessage(err: string): string {
  const lower = err.toLowerCase();
  if (lower.includes("referral_required")) {
    return "A referral code is required to create an account.";
  }
  if (lower.includes("invalid_referral_code")) {
    return "That referral code is not valid. Check the code and try again.";
  }
  if (lower.includes("location_required")) {
    return "Select your city or municipality from the list to continue.";
  }
  if (lower.includes("email not confirmed")) {
    return "Confirm your email from the message we sent, then sign in.";
  }
  if (
    lower.includes("database error saving new user") ||
    lower.includes("unexpected_failure")
  ) {
    return "We could not finish creating your account. Please try again in a moment or contact support if this continues.";
  }
  return err;
}
