import { createAdminClient } from "@/lib/supabase/admin";
import { SIGNUP_BONUS_PHP } from "@/lib/plans";
import { walletApply } from "@/lib/wallet";

/** Idempotent: credit deposit wallet once if the signup trigger did not run. */
export async function ensureSignupBonus(userId: string): Promise<boolean> {
  const admin = createAdminClient();
  const { data: existing } = await admin
    .from("wallet_ledger")
    .select("id")
    .eq("user_id", userId)
    .eq("entry_type", "signup_bonus")
    .limit(1)
    .maybeSingle();

  if (existing) return false;

  const { data: wallet } = await admin
    .from("wallets")
    .select("user_id")
    .eq("user_id", userId)
    .maybeSingle();

  if (!wallet) {
    const { error: walletErr } = await admin
      .from("wallets")
      .insert({ user_id: userId });
    if (walletErr) {
      console.error("[signup-bonus] wallet insert", walletErr.message);
      return false;
    }
  }

  try {
    await walletApply(
      userId,
      "deposit",
      SIGNUP_BONUS_PHP,
      "signup_bonus",
      userId,
      { reason: "welcome" },
    );
    return true;
  } catch (e) {
    console.error("[signup-bonus] wallet_apply", e);
    return false;
  }
}