import { WITHDRAWAL_FEE_PHP } from "@/lib/plans";

/** Gross amount (before fee) — auto-send payout without HQ approval. */
export const AUTO_PAYOUT_MAX_GROSS_PHP = 10_000;

export function isSuperAdminRole(role: unknown): boolean {
  return role === "super_admin";
}

/** Filter for member/HQ withdrawal lists (hidden rows remain in DB for audit). */
export const WITHDRAWAL_LIST_VISIBLE = false;

export function applyWithdrawalListVisibility<
  Q extends { eq: (column: string, value: boolean) => Q },
>(query: Q): Q {
  return query.eq("hidden_from_history", WITHDRAWAL_LIST_VISIBLE);
}

/** `tax` is stored in `withdrawals.tax_amount` (flat withdrawal fee). */
export function computeWithdrawalTaxAndNet(
  gross: number,
  options?: { taxExempt?: boolean },
): { tax: number; net: number } {
  const taxExempt = options?.taxExempt ?? false;
  const tax = taxExempt ? 0 : WITHDRAWAL_FEE_PHP;
  const net = Math.round((gross - tax) * 100) / 100;
  return { tax, net };
}

export const WITHDRAWAL_PAYOUT_MER_PREFIX = "MAGWD";

export function isWithdrawalPayoutMerOrderNo(merOrderNo: string): boolean {
  return merOrderNo.startsWith(WITHDRAWAL_PAYOUT_MER_PREFIX);
}

export function withdrawalPayoutMerOrderNo(
  withdrawalId: string,
  attempt: number,
): string {
  const compact = withdrawalId.replace(/-/g, "").slice(0, 20);
  return `${WITHDRAWAL_PAYOUT_MER_PREFIX}${compact}A${attempt}`.slice(0, 32);
}

export type MemberWithdrawalDisplayStatus =
  | "pending"
  | "sent"
  | "failed"
  | "failed_refund_pending";

export function memberWithdrawalDisplayStatus(row: {
  status: string;
  refund_status: string;
}): MemberWithdrawalDisplayStatus {
  if (row.status === "completed") return "sent";
  if (row.status === "pending" || row.status === "processing") return "pending";
  if (row.status === "frozen") return "failed_refund_pending";
  if (row.status === "failed" || row.status === "rejected") {
    return row.refund_status === "completed" ? "failed" : "failed_refund_pending";
  }
  return "pending";
}

/** Member-facing display: mask GCash/Maya/account numbers, keep last 2 characters. */
export function maskWithdrawalDestinationNumber(account: string): string {
  const raw = account.trim();
  if (!raw) return raw;
  if (raw.length <= 2) return raw;
  return `${"*".repeat(raw.length - 2)}${raw.slice(-2)}`;
}

export function memberWithdrawalStatusLabel(
  display: MemberWithdrawalDisplayStatus,
): { title: string; subtitle?: string } {
  switch (display) {
    case "pending":
      return { title: "Pending" };
    case "sent":
      return { title: "Completed" };
    case "failed":
      return { title: "Failed" };
    case "failed_refund_pending":
      return { title: "Failed", subtitle: "Refund pending" };
  }
}
