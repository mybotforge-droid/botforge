"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ChevronDown } from "lucide-react";
import { SubPageHeader } from "@/components/member/SubPageHeader";
import TrackingTimeline, { type TimelineItem } from "@/components/ui/tracking-timeline";
import { formatPhp } from "@/lib/format";
import { createClient } from "@/lib/supabase/client";
import { formatWalletWhen } from "@/lib/wallet-earnings";
import {
  applyHiddenWithdrawalLedgerExclusion,
  filterLedgerRowsForDisplay,
} from "@/lib/wallet-ledger-visibility";
import {
  HISTORY_ENTRY_LABELS,
  HISTORY_FILTER_OPTIONS,
  HISTORY_PAGE_SIZE,
  type HistoryFilter,
  entryTypesForHistoryFilter,
} from "@/lib/wallet-history";
import { historyTimelineAppearance } from "@/lib/wallet-history-icons";
import { withdrawMethodLabel } from "@/lib/starpago";
import {
  maskWithdrawalDestinationNumber,
  memberWithdrawalDisplayStatus,
  memberWithdrawalStatusLabel,
} from "@/lib/withdrawals";

type LedgerRow = {
  id: string;
  amount: number;
  entry_type: string;
  created_at: string;
  reference_id: string | null;
  metadata: Record<string, unknown> | null;
};

type WithdrawalMeta = {
  status: string;
  refund_status: string;
  destination_type: string;
  destination_number: string;
  net_amount: number;
  failure_reason: string | null;
};

function referralLevelLabel(meta: Record<string, unknown> | null): string | null {
  if (!meta || typeof meta.level !== "string") return null;
  const level = meta.level;
  if (level === "A") return "L1";
  if (level === "B") return "L2";
  if (level === "C") return "L3";
  if (level === "L1" || level === "L2" || level === "L3") return level;
  return level;
}

function withdrawalTimelineStatus(
  wd: WithdrawalMeta | undefined,
): TimelineItem["status"] {
  if (!wd) return "completed";
  const display = memberWithdrawalDisplayStatus(wd);
  if (display === "pending") return "in-progress";
  return "completed";
}

function rowToTimelineItem(
  row: LedgerRow,
  withdrawalById: Map<string, WithdrawalMeta>,
): TimelineItem {
  const title = HISTORY_ENTRY_LABELS[row.entry_type] ?? row.entry_type;
  const positive = row.amount > 0;
  const wd =
    row.entry_type === "withdrawal_request" && row.reference_id
      ? withdrawalById.get(row.reference_id)
      : undefined;

  let subtitle: string | undefined;
  if (row.entry_type === "withdrawal_refund" && row.reference_id) {
    const linked = withdrawalById.get(row.reference_id);
    const reason = linked?.failure_reason?.trim();
    subtitle = reason
      ? `Returned to balance · ${reason}`
      : "Returned to balance after payout could not be sent";
  } else if (wd && row.entry_type === "withdrawal_request") {
    const labels = memberWithdrawalStatusLabel(memberWithdrawalDisplayStatus(wd));
    const dest = withdrawMethodLabel(wd.destination_type);
    subtitle = `${labels.title} · ${dest} ${maskWithdrawalDestinationNumber(wd.destination_number)}`;
    if (labels.subtitle) subtitle += ` · ${labels.subtitle}`;
    const reason = wd.failure_reason?.trim();
    if (reason && memberWithdrawalDisplayStatus(wd) !== "pending") {
      subtitle += ` · ${reason}`;
    }
  } else if (row.entry_type === "referral_upgrade") {
    const level = referralLevelLabel(row.metadata);
    if (level) subtitle = `Level ${level}`;
  } else if (row.entry_type === "user_bot_purchase") {
    const name = row.metadata?.bot_name;
    if (typeof name === "string" && name.trim()) subtitle = name.trim();
  }

  const displayAmount =
    row.entry_type === "withdrawal_request" && wd
      ? formatPhp(-Math.abs(wd.net_amount))
      : formatPhp(row.amount);

  const status: TimelineItem["status"] =
    row.entry_type === "withdrawal_request"
      ? withdrawalTimelineStatus(wd)
      : "completed";

  const { icon, iconNodeClass } = historyTimelineAppearance(row.entry_type, status);

  return {
    id: row.id,
    title,
    date: formatWalletWhen(row.created_at),
    status,
    icon,
    iconNodeClass,
    subtitle,
    amount: displayAmount,
    amountTone: positive ? "positive" : row.amount < 0 ? "negative" : "neutral",
  };
}

export function WithdrawalHistoryView() {
  const [filter, setFilter] = useState<HistoryFilter>("all");
  const [rows, setRows] = useState<LedgerRow[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [withdrawalById, setWithdrawalById] = useState<Map<string, WithdrawalMeta>>(
    new Map(),
  );

  const pages = Math.max(1, Math.ceil(total / HISTORY_PAGE_SIZE));
  const from = total === 0 ? 0 : (page - 1) * HISTORY_PAGE_SIZE + 1;
  const to = Math.min(total, page * HISTORY_PAGE_SIZE);

  const load = useCallback(async () => {
    setLoading(true);
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      setLoading(false);
      return;
    }

    await fetch("/api/wallet/withdrawals/sync", { method: "POST" }).catch(() => {});

    const { data: hiddenWdRows } = await supabase
      .from("withdrawals")
      .select("id")
      .eq("user_id", user.id)
      .eq("hidden_from_history", true);
    const hiddenWithdrawalIds = new Set((hiddenWdRows ?? []).map((r) => r.id));

    const types = [...entryTypesForHistoryFilter(filter)];
    const rangeFrom = (page - 1) * HISTORY_PAGE_SIZE;
    const rangeTo = rangeFrom + HISTORY_PAGE_SIZE - 1;

    let countQuery = supabase
      .from("wallet_ledger")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .in("entry_type", types);
    let rowsQuery = supabase
      .from("wallet_ledger")
      .select("id, amount, entry_type, created_at, reference_id, metadata")
      .eq("user_id", user.id)
      .in("entry_type", types)
      .order("created_at", { ascending: false })
      .range(rangeFrom, rangeTo);

    countQuery = applyHiddenWithdrawalLedgerExclusion(countQuery, hiddenWithdrawalIds);
    rowsQuery = applyHiddenWithdrawalLedgerExclusion(rowsQuery, hiddenWithdrawalIds);

    const [{ count }, { data: ledgerRows }] = await Promise.all([countQuery, rowsQuery]);

    const totalCount = count ?? 0;
    setTotal(totalCount);

    const maxPage = Math.max(1, Math.ceil(totalCount / HISTORY_PAGE_SIZE));
    if (page > maxPage) {
      setPage(maxPage);
      setLoading(false);
      return;
    }

    const visible = filterLedgerRowsForDisplay(
      (ledgerRows ?? []).map((r) => ({
        ...r,
        reference_id: r.reference_id ?? null,
      })),
      hiddenWithdrawalIds,
    );

    const mapped: LedgerRow[] = visible.map((r) => ({
      id: r.id,
      amount: Number(r.amount),
      entry_type: r.entry_type,
      created_at: r.created_at,
      reference_id: r.reference_id,
      metadata: r.metadata as Record<string, unknown> | null,
    }));

    const wdIds = [
      ...new Set(
        mapped
          .filter(
            (r) =>
              (r.entry_type === "withdrawal_request" ||
                r.entry_type === "withdrawal_refund") &&
              r.reference_id,
          )
          .map((r) => r.reference_id as string),
      ),
    ];

    let wdMap = new Map<string, WithdrawalMeta>();
    if (wdIds.length > 0) {
      const { data: wdRows } = await supabase
        .from("withdrawals")
        .select(
          "id, status, refund_status, destination_type, destination_number, net_amount, failure_reason",
        )
        .in("id", wdIds);
      wdMap = new Map(
        (wdRows ?? []).map((w) => [
          w.id,
          {
            status: w.status,
            refund_status: w.refund_status,
            destination_type: w.destination_type,
            destination_number: w.destination_number,
            net_amount: Number(w.net_amount),
            failure_reason: w.failure_reason ?? null,
          },
        ]),
      );
    }

    setWithdrawalById(wdMap);
    setRows(mapped);
    setLoading(false);
  }, [filter, page]);

  useEffect(() => {
    void load();
  }, [load]);

  const timelineItems = useMemo(
    () => rows.map((r) => rowToTimelineItem(r, withdrawalById)),
    [rows, withdrawalById],
  );

  function onFilterChange(next: HistoryFilter) {
    setFilter(next);
    setPage(1);
  }

  function goPage(next: number) {
    const p = Math.min(Math.max(1, next), pages);
    if (p === page) return;
    setPage(p);
  }

  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      <SubPageHeader title="History" back="/home" />

      <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-6">
        <div className="mb-4">
          <label htmlFor="history-filter" className="mb-1.5 block text-xs font-semibold text-[var(--color-muted-foreground)]">
            Filter
          </label>
          <div className="relative">
            <select
              id="history-filter"
              value={filter}
              onChange={(e) => onFilterChange(e.target.value as HistoryFilter)}
              className="w-full cursor-pointer appearance-none rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] py-2.5 pl-3 pr-10 text-sm font-semibold text-[var(--color-foreground)] shadow-sm outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/20"
            >
              {HISTORY_FILTER_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            <ChevronDown
              className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden
            />
          </div>
        </div>

        <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-5 shadow-[0_8px_30px_rgba(15,23,42,0.06)]">
          <div className="mb-5 flex items-end justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold text-[var(--color-foreground)]">Order history</h2>
              <p className="text-xs text-[var(--color-muted-foreground)]">
                Deposits, withdrawals, commissions, and bot earnings
              </p>
            </div>
            {total > 0 ? (
              <p className="text-xs font-medium text-[var(--color-muted-foreground)]">
                {total} {total === 1 ? "item" : "items"}
              </p>
            ) : null}
          </div>

          {loading && rows.length === 0 ? (
            <p className="py-12 text-center text-sm text-[var(--color-muted-foreground)]">Loading…</p>
          ) : timelineItems.length === 0 ? (
            <div className="py-12 text-center">
              <p className="text-sm font-semibold text-[var(--color-foreground)]">No transactions yet</p>
              <p className="mt-1 text-xs text-[var(--color-muted-foreground)]">
                Activity in this category will show up here.
              </p>
            </div>
          ) : (
            <TrackingTimeline items={timelineItems} />
          )}
        </div>

        {total > HISTORY_PAGE_SIZE ? (
          <nav
            className="mt-4 flex items-center justify-between gap-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] px-3 py-2.5 shadow-sm"
            aria-label="History pagination"
          >
            <button
              type="button"
              disabled={page <= 1 || loading}
              onClick={() => goPage(page - 1)}
              className="cursor-pointer rounded-lg border border-indigo-200 bg-white px-3 py-1.5 text-xs font-semibold text-indigo-600 transition hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Previous
            </button>
            <p className="text-center text-[11px] text-[var(--color-muted-foreground)]">
              <span className="font-mono font-medium text-[var(--color-foreground)]">
                {from}–{to}
              </span>{" "}
              of {total}
              <span className="hidden sm:inline">
                {" "}
                · Page {page}/{pages}
              </span>
            </p>
            <button
              type="button"
              disabled={page >= pages || loading}
              onClick={() => goPage(page + 1)}
              className="cursor-pointer rounded-lg border border-indigo-200 bg-white px-3 py-1.5 text-xs font-semibold text-indigo-600 transition hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Next
            </button>
          </nav>
        ) : null}
      </div>
    </div>
  );
}