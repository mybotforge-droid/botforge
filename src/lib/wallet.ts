import { createAdminClient } from "@/lib/supabase/admin";

export type WalletBucket = "deposit" | "spending" | "withdrawal";

export async function walletApply(
  userId: string,
  bucket: WalletBucket,
  delta: number,
  entryType: string,
  referenceId?: string,
  metadata?: Record<string, unknown>,
): Promise<void> {
  const admin = createAdminClient();
  const { error } = await admin.rpc("wallet_apply", {
    p_user_id: userId,
    p_bucket: bucket,
    p_delta: delta,
    p_entry_type: entryType,
    p_reference_id: referenceId ?? null,
    p_meta: metadata ?? {},
  });
  if (error) throw new Error(error.message);
}

export function walletTotal(wallet: { deposit: number; withdrawal: number }) {
  return wallet.deposit + wallet.withdrawal;
}

/** Moves deposit → withdrawal so a withdrawal debit can use the full member balance. */
export async function fundWithdrawalBucket(
  userId: string,
  gross: number,
): Promise<void> {
  const wallet = await getWallet(userId);
  if (walletTotal(wallet) < gross) {
    throw new Error("insufficient_balance");
  }
  const shortfall = gross - wallet.withdrawal;
  if (shortfall <= 0) return;

  const admin = createAdminClient();
  const { error } = await admin.rpc("wallet_transfer_internal", {
    p_user_id: userId,
    p_from: "deposit",
    p_to: "withdrawal",
    p_amount: shortfall,
  });
  if (error) throw new Error(error.message);
}

export async function getWallet(userId: string) {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("wallets")
    .select("deposit_balance, spending_balance, withdrawal_balance")
    .eq("user_id", userId)
    .single();
  if (error) throw new Error(error.message);
  return {
    deposit: Number(data.deposit_balance),
    spending: Number(data.spending_balance),
    withdrawal: Number(data.withdrawal_balance),
  };
}
