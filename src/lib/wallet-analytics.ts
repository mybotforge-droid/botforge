import { WITHDRAWAL_EARNING_ENTRY_TYPES } from "./wallet-earnings";

export type LedgerSlice = {
  amount: number;
  entry_type: string;
  created_at: string;
};

export type EarningBucket = "bots" | "team" | "perks";

const TEAM_TYPES = new Set(["referral_ad", "referral_upgrade", "agent_sale"]);
const PERK_TYPES = new Set(["daily_checkin", "starpago_deposit"]);

/** Bot withdrawal profit (episodes / ads), not check-ins or deposits. */
const BOT_PROFIT_TYPES = new Set(["drama_episode", "ad_reward", "bot_daily_accrual"]);

/** Referral commission credits on the withdrawal wallet. */
const REFERRAL_COMMISSION_TYPES = TEAM_TYPES;

export function earningBucket(entryType: string): EarningBucket {
  if (TEAM_TYPES.has(entryType)) return "team";
  if (PERK_TYPES.has(entryType)) return "perks";
  return "bots";
}

export function isEarningEntry(entryType: string, amount: number): boolean {
  if (amount <= 0) return false;
  return (WITHDRAWAL_EARNING_ENTRY_TYPES as readonly string[]).includes(entryType);
}

/** Home “Earned today / this week”: bot profit + referral commissions only. */
export function isHomeEarnedEntry(entryType: string, amount: number): boolean {
  if (amount <= 0) return false;
  return BOT_PROFIT_TYPES.has(entryType) || REFERRAL_COMMISSION_TYPES.has(entryType);
}

/** Manila calendar date key yyyy-mm-dd */
export function manilaDayKey(iso: string): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Manila",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date(iso));
  const y = parts.find((p) => p.type === "year")?.value;
  const m = parts.find((p) => p.type === "month")?.value;
  const d = parts.find((p) => p.type === "day")?.value;
  return `${y}-${m}-${d}`;
}

export function greetingForHour(hour: number): string {
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

export function weekDayLabels(): string[] {
  return ["SU", "MO", "TU", "WE", "TH", "FR", "SA"];
}

export function last7ManilaKeys(): string[] {
  const keys: string[] = [];
  const now = new Date();
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    keys.push(manilaDayKey(d.toISOString()));
  }
  return keys;
}

export function aggregateWeekEarnings(rows: LedgerSlice[]) {
  const keys = last7ManilaKeys();
  const totals = keys.map((k) => ({ key: k, bots: 0, team: 0, perks: 0, total: 0 }));
  const index = new Map(keys.map((k, i) => [k, i]));

  for (const row of rows) {
    if (!isHomeEarnedEntry(row.entry_type, row.amount)) continue;
    const k = manilaDayKey(row.created_at);
    const idx = index.get(k);
    if (idx === undefined) continue;
    const bucket = earningBucket(row.entry_type);
    totals[idx][bucket] += row.amount;
    totals[idx].total += row.amount;
  }

  return { keys, totals };
}

export function sumTodayEarnings(rows: LedgerSlice[]): number {
  const today = manilaDayKey(new Date().toISOString());
  return rows
    .filter(
      (r) => isHomeEarnedEntry(r.entry_type, r.amount) && manilaDayKey(r.created_at) === today,
    )
    .reduce((s, r) => s + r.amount, 0);
}

export function todayMix(rows: LedgerSlice[]) {
  const today = manilaDayKey(new Date().toISOString());
  let bots = 0;
  let team = 0;
  let perks = 0;
  for (const row of rows) {
    if (!isEarningEntry(row.entry_type, row.amount)) continue;
    if (manilaDayKey(row.created_at) !== today) continue;
    const b = earningBucket(row.entry_type);
    if (b === "bots") bots += row.amount;
    else if (b === "team") team += row.amount;
    else perks += row.amount;
  }
  return { bots, team, perks, total: bots + team + perks };
}