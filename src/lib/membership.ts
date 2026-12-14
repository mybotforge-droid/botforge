import { createAdminClient } from "@/lib/supabase/admin";
import type { PlanSlug } from "@/lib/plans";

export async function getEffectivePlanSlug(userId: string): Promise<PlanSlug> {
  const admin = createAdminClient();
  const { data } = await admin
    .from("profiles")
    .select("plan_slug, trial_ends_at, subscription_ends_at")
    .eq("id", userId)
    .single();

  if (!data) return "trial";
  const now = Date.now();
  if (data.plan_slug !== "trial" && data.subscription_ends_at) {
    if (new Date(data.subscription_ends_at).getTime() > now) {
      return data.plan_slug as PlanSlug;
    }
    return "trial";
  }
  if (data.trial_ends_at && new Date(data.trial_ends_at).getTime() > now) {
    return "trial";
  }
  return "trial";
}

/** Paid plan slug while `subscription_ends_at` is still in the future, else null. */
export async function getActiveSubscriptionPlanSlug(
  userId: string,
): Promise<PlanSlug | null> {
  const admin = createAdminClient();
  const { data } = await admin
    .from("profiles")
    .select("plan_slug, subscription_ends_at")
    .eq("id", userId)
    .single();

  if (!data || data.plan_slug === "trial" || !data.subscription_ends_at) {
    return null;
  }
  if (new Date(data.subscription_ends_at).getTime() > Date.now()) {
    return data.plan_slug as PlanSlug;
  }
  return null;
}

export const WITHDRAWAL_REQUIRES_ACTIVE_BOT_MESSAGE =
  "Withdrawals require an active bot. Forge a bot on the Bots tab to unlock payouts.";

/** @deprecated Use WITHDRAWAL_REQUIRES_ACTIVE_BOT_MESSAGE */
export const WITHDRAWAL_REQUIRES_ACTIVE_PLAN_MESSAGE =
  WITHDRAWAL_REQUIRES_ACTIVE_BOT_MESSAGE;

export async function hasActivePaidSubscription(userId: string): Promise<boolean> {
  return (await getActiveSubscriptionPlanSlug(userId)) != null;
}

/** At least one bot with status active and ends_at in the future. */
export async function hasActiveUserBot(userId: string): Promise<boolean> {
  const admin = createAdminClient();
  const now = new Date().toISOString();
  const { data } = await admin
    .from("user_bots")
    .select("id")
    .eq("user_id", userId)
    .eq("status", "active")
    .gt("ends_at", now)
    .limit(1)
    .maybeSingle();
  return Boolean(data?.id);
}

export async function canMemberWithdraw(userId: string): Promise<boolean> {
  if (await hasActivePaidSubscription(userId)) return true;
  return hasActiveUserBot(userId);
}

export function canWithdrawFromClientSnapshot(input: {
  planSlug: string | null | undefined;
  subscriptionEndsAt: string | null | undefined;
  hasActiveUserBot: boolean;
}): boolean {
  if (input.hasActiveUserBot) return true;
  if (!input.planSlug || input.planSlug === "trial" || !input.subscriptionEndsAt) {
    return false;
  }
  return new Date(input.subscriptionEndsAt).getTime() > Date.now();
}
