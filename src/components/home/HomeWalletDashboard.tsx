"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowDownToLine, History, LineChart, Plus } from "lucide-react";
import { formatPhp } from "@/lib/format";
import { HomeAccordionSection } from "@/components/home/HomeAccordionSection";
import { HomeMyBotsSection } from "@/components/home/HomeMyBotsSection";

const BALANCE_ROBOT_AVATAR = "/assets/Glowing%20Neon%20Robot%20Avatar.png";

type Props = {
  greeting: string;
  displayName: string;
  balance: number;
  earnedToday: number;
  weekTotal: number;
  myTotalBots: number;
  totalDeposit: number;
  onTopUp: () => void;
  onWithdraw: () => void;
};

function ActionButton({
  label,
  icon: Icon,
  iconClass,
  onClick,
  href,
}: {
  label: string;
  icon: typeof Plus;
  iconClass: string;
  onClick?: () => void;
  href?: string;
}) {
  const inner = (
    <>
      <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white shadow-[0_10px_28px_rgba(15,23,42,0.08)] ring-1 ring-slate-100">
        <Icon className={`h-6 w-6 ${iconClass}`} strokeWidth={2} />
      </span>
      <span className="text-xs font-semibold text-slate-600">{label}</span>
    </>
  );

  if (href) {
    return (
      <Link
        href={href}
        className="flex cursor-pointer flex-col items-center gap-2 outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 focus-visible:ring-offset-2"
      >
        {inner}
      </Link>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      className="flex cursor-pointer flex-col items-center gap-2 outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 focus-visible:ring-offset-2"
    >
      {inner}
    </button>
  );
}

export function HomeWalletDashboard({
  greeting,
  displayName,
  balance,
  earnedToday,
  weekTotal,
  myTotalBots,
  totalDeposit,
  onTopUp,
  onWithdraw,
}: Props) {
  const [statsOpen, setStatsOpen] = useState(false);

  return (
    <div className="space-y-5">
      <header>
        <p className="text-sm font-semibold text-[var(--color-muted-foreground)]">{greeting}</p>
        <h1 className="truncate text-xl font-extrabold text-[var(--color-foreground)]">{displayName}</h1>
      </header>

      <div
        className="relative min-h-[11.5rem] overflow-hidden rounded-[1.35rem] px-6 py-10 text-white shadow-[0_16px_48px_rgba(79,70,229,0.28)]"
        style={{
          background:
            "linear-gradient(135deg, #6366f1 0%, #7c3aed 48%, #a855f7 100%)",
        }}
      >
        <div
          className="pointer-events-none absolute -right-6 top-0 h-40 w-40 rounded-full bg-white/10 blur-2xl"
          aria-hidden
        />
        <div
          className="pointer-events-none absolute -bottom-16 left-1/4 h-48 w-[140%] rounded-[50%] bg-white/[0.07]"
          aria-hidden
        />
        <div
          className="pointer-events-none absolute inset-0 opacity-30"
          aria-hidden
          style={{
            backgroundImage:
              "repeating-linear-gradient(-12deg, transparent, transparent 18px, rgba(255,255,255,0.06) 18px, rgba(255,255,255,0.06) 19px)",
          }}
        />
        <div className="relative flex h-full min-h-[7.5rem] items-center justify-between gap-3">
          <div className="min-w-0 shrink-0">
            <p className="text-sm font-medium text-white/85">Balance</p>
            <p className="mt-3 text-[2.25rem] font-extrabold leading-none tracking-tight">
              {formatPhp(balance)}
            </p>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={BALANCE_ROBOT_AVATAR}
            alt=""
            width={96}
            height={96}
            className="pointer-events-none h-20 w-auto max-w-[30%] shrink animate-balance-robot-float object-contain object-right drop-shadow-[0_6px_16px_rgba(0,0,0,0.2)]"
            aria-hidden
          />
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2 px-1">
        <ActionButton
          label="Top Up"
          icon={Plus}
          iconClass="text-violet-600"
          onClick={onTopUp}
        />
        <ActionButton
          label="Withdraw"
          icon={ArrowDownToLine}
          iconClass="text-blue-600"
          onClick={onWithdraw}
        />
        <ActionButton
          label="History"
          icon={History}
          iconClass="text-fuchsia-500"
          href="/wallet/withdrawals"
        />
      </div>

      <HomeAccordionSection
        icon={LineChart}
        title="Statistics"
        subtitle="Bot profit and referral commissions"
        open={statsOpen}
        onToggle={() => setStatsOpen((v) => !v)}
      >
        <div className="grid grid-cols-2 gap-px bg-[var(--color-border)]">
          <StatCell label="Earned today" value={formatPhp(earnedToday)} />
          <StatCell label="Earned this week" value={formatPhp(weekTotal)} />
          <StatCell label="My total bots" value={String(myTotalBots)} />
          <StatCell label="Total deposit" value={formatPhp(totalDeposit)} />
        </div>
      </HomeAccordionSection>

      <HomeMyBotsSection />
    </div>
  );
}

function StatCell({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-[var(--color-card)] px-4 py-3.5">
      <p className="text-[10px] font-semibold uppercase tracking-wide text-[var(--color-muted-foreground)]">
        {label}
      </p>
      <p className="mt-1 text-base font-extrabold tabular-nums text-[var(--color-foreground)]">{value}</p>
    </div>
  );
}