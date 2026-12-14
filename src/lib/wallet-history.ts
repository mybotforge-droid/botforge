/** Member transaction history: filters and entry-type grouping. */

export type HistoryFilter = "all" | "deposit" | "withdrawal" | "commission" | "bot";

export const HISTORY_PAGE_SIZE = 15;

export const HISTORY_FILTER_OPTIONS: { value: HistoryFilter; label: string }[] = [
  { value: "all", label: "All transactions" },
  { value: "deposit", label: "Deposit" },
  { value: "withdrawal", label: "Withdrawal" },
  { value: "commission", label: "Commission earned" },
  { value: "bot", label: "Earned from bot" },
];

const DEPOSIT_ENTRY_TYPES = [
  "starpago_deposit",
  "user_bot_purchase",
  "signup_bonus",
] as const;
const WITHDRAWAL_ENTRY_TYPES = ["withdrawal_request", "withdrawal_refund"] as const;
const COMMISSION_ENTRY_TYPES = ["referral_ad", "referral_upgrade", "agent_sale"] as const;
const BOT_ENTRY_TYPES = ["drama_episode", "ad_reward", "bot_daily_accrual"] as const;

export const ALL_HISTORY_ENTRY_TYPES = [
  ...DEPOSIT_ENTRY_TYPES,
  ...WITHDRAWAL_ENTRY_TYPES,
  ...COMMISSION_ENTRY_TYPES,
  ...BOT_ENTRY_TYPES,
] as const;

export function entryTypesForHistoryFilter(filter: HistoryFilter): readonly string[] {
  switch (filter) {
    case "deposit":
      return DEPOSIT_ENTRY_TYPES;
    case "withdrawal":
      return WITHDRAWAL_ENTRY_TYPES;
    case "commission":
      return COMMISSION_ENTRY_TYPES;
    case "bot":
      return BOT_ENTRY_TYPES;
    default:
      return ALL_HISTORY_ENTRY_TYPES;
  }
}

export function historyCategoryForEntryType(
  entryType: string,
): HistoryFilter | null {
  if ((DEPOSIT_ENTRY_TYPES as readonly string[]).includes(entryType)) return "deposit";
  if ((WITHDRAWAL_ENTRY_TYPES as readonly string[]).includes(entryType)) return "withdrawal";
  if ((COMMISSION_ENTRY_TYPES as readonly string[]).includes(entryType)) return "commission";
  if ((BOT_ENTRY_TYPES as readonly string[]).includes(entryType)) return "bot";
  return null;
}

export const HISTORY_ENTRY_LABELS: Record<string, string> = {
  starpago_deposit: "Deposit",
  signup_bonus: "Sign-up bonus",
  user_bot_purchase: "Bot activation",
  withdrawal_request: "Withdrawal",
  withdrawal_refund: "Withdrawal refund",
  referral_ad: "Referral commission",
  referral_upgrade: "Referral commission",
  agent_sale: "Referral commission",
  drama_episode: "Bot earnings",
  ad_reward: "Bot earnings",
  bot_daily_accrual: "Bot daily earnings",
};