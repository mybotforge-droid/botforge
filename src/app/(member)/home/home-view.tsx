"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import {
  aggregateWeekEarnings,
  greetingForHour,
  sumTodayEarnings,
  type LedgerSlice,
} from "@/lib/wallet-analytics";
import { applyHiddenWithdrawalLedgerExclusion } from "@/lib/wallet-ledger-visibility";
import { MintHeader } from "@/components/mint/MintHeader";
import { HomeWalletDashboard } from "@/components/home/HomeWalletDashboard";
import { TopupSheet } from "@/components/wallet/TopupSheet";
import { WithdrawSheet } from "@/components/wallet/WithdrawSheet";
import { AlertDialog } from "@/components/member/AlertDialog";
import { useMemberWalletRealtime } from "@/lib/use-member-wallet-realtime";
import { canWithdrawFromClientSnapshot } from "@/lib/membership";
import {
  syncMemberDepositsClient,
  topupReturnDepositId,
} from "@/lib/sync-member-deposits-client";

export function HomeView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [userId, setUserId] = useState<string | null>(null);
  const [deposit, setDeposit] = useState(0);
  const [withdrawal, setWithdrawal] = useState(0);
  const [displayName, setDisplayName] = useState<string | null>(null);
  const [earningsRows, setEarningsRows] = useState<LedgerSlice[]>([]);
  const [topupOpen, setTopupOpen] = useState(false);
  const [withdrawOpen, setWithdrawOpen] = useState(false);
  const [myTotalBots, setMyTotalBots] = useState(0);
  const [canWithdraw, setCanWithdraw] = useState(false);
  const [withdrawTaxExempt, setWithdrawTaxExempt] = useState(false);
  const [withdrawBlockedOpen, setWithdrawBlockedOpen] = useState(false);

  const [clientReady, setClientReady] = useState(false);
  const [greeting, setGreeting] = useState("Hello");

  useEffect(() => {
    setClientReady(true);
    const hour = Number(
      new Intl.DateTimeFormat("en-US", {
        timeZone: "Asia/Manila",
        hour: "numeric",
        hour12: false,
      }).format(new Date()),
    );
    setGreeting(greetingForHour(hour));
  }, []);

  const earnedToday = clientReady ? sumTodayEarnings(earningsRows) : 0;
  const weekTotal = useMemo(() => {
    if (!clientReady) return 0;
    const week = aggregateWeekEarnings(earningsRows);
    return week.totals.reduce((s, t) => s + t.total, 0);
  }, [clientReady, earningsRows]);

  const balance = deposit + withdrawal;
  const name = displayName?.trim() || "Member";

  const load = useCallback(async () => {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    const returnDepositId = topupReturnDepositId(searchParams);
    await syncMemberDepositsClient(returnDepositId ?? undefined);

    setUserId(user.id);
    setWithdrawTaxExempt(user.app_metadata?.role === "super_admin");

    const [{ data: wallet }, { data: profile }] = await Promise.all([
      supabase
        .from("wallets")
        .select("deposit_balance, withdrawal_balance")
        .eq("user_id", user.id)
        .single(),
      supabase
        .from("profiles")
        .select("display_name, plan_slug, subscription_ends_at")
        .eq("id", user.id)
        .single(),
    ]);

    const { count: activeBotCount } = await supabase
      .from("user_bots")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .eq("status", "active")
      .gt("ends_at", new Date().toISOString());

    if (profile) {
      setDisplayName(profile.display_name);
      setCanWithdraw(
        canWithdrawFromClientSnapshot({
          planSlug: profile.plan_slug,
          subscriptionEndsAt: profile.subscription_ends_at,
          hasActiveUserBot: (activeBotCount ?? 0) > 0,
        }),
      );
    }

    if (wallet) {
      setDeposit(Number(wallet.deposit_balance));
      setWithdrawal(Number(wallet.withdrawal_balance));
    }

    const { data: hiddenWdRows } = await supabase
      .from("withdrawals")
      .select("id")
      .eq("user_id", user.id)
      .eq("hidden_from_history", true);
    const hiddenWithdrawalIds = new Set((hiddenWdRows ?? []).map((r) => r.id));

    const since = new Date();
    since.setDate(since.getDate() - 8);

    let ledgerQuery = supabase
      .from("wallet_ledger")
      .select("amount, entry_type, created_at")
      .eq("user_id", user.id)
      .gte("created_at", since.toISOString())
      .order("created_at", { ascending: false });
    ledgerQuery = applyHiddenWithdrawalLedgerExclusion(ledgerQuery, hiddenWithdrawalIds);

    const { data: rows } = await ledgerQuery;

    setEarningsRows(
      (rows ?? []).map((r) => ({
        amount: Number(r.amount),
        entry_type: r.entry_type,
        created_at: r.created_at,
      })),
    );

    try {
      const { count } = await supabase
        .from("user_bots")
        .select("*", { count: "exact", head: true })
        .eq("user_id", user.id);
      setMyTotalBots(count ?? 0);
    } catch {
      setMyTotalBots(0);
    }
  }, [searchParams]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    const returnDepositId = topupReturnDepositId(searchParams);
    if (!returnDepositId) return;
    router.replace("/home", { scroll: false });
  }, [searchParams, router]);

  useMemberWalletRealtime(userId, () => {
    void load();
  });

  function openWithdraw() {
    if (canWithdraw) setWithdrawOpen(true);
    else setWithdrawBlockedOpen(true);
  }

  return (
    <div className="relative flex min-h-0 flex-1 flex-col pb-2">
      <MintHeader />

      <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-4 pt-1">
        <HomeWalletDashboard
          greeting={greeting}
          displayName={name}
          balance={balance}
          earnedToday={earnedToday}
          weekTotal={weekTotal}
          myTotalBots={myTotalBots}
          totalDeposit={deposit}
          onTopUp={() => setTopupOpen(true)}
          onWithdraw={openWithdraw}
        />
      </div>

      <TopupSheet open={topupOpen} onClose={() => setTopupOpen(false)} />
      <WithdrawSheet
        open={withdrawOpen}
        onClose={() => setWithdrawOpen(false)}
        maxAmount={balance}
        taxExempt={withdrawTaxExempt}
        onSuccess={() => void load()}
      />
      <AlertDialog
        open={withdrawBlockedOpen}
        onClose={() => setWithdrawBlockedOpen(false)}
        title="Active bot required"
        message={
          <>
            Withdrawals require an active bot.{" "}
            <Link
              href="/bots"
              className="font-semibold text-brand-accent underline"
              onClick={() => setWithdrawBlockedOpen(false)}
            >
              Open bot showroom
            </Link>
          </>
        }
      />
    </div>
  );
}