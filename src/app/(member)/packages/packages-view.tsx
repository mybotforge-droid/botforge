"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ChevronLeft,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { MintHeader } from "@/components/mint/MintHeader";
import { MintCard } from "@/components/mint/MintCard";
import { MintPrimaryButton } from "@/components/mint/MintPrimaryButton";
import { PlanBadgeVisual } from "@/components/member/PlanBadgeVisual";
import { formatPhp, formatDateManila, daysRemainingUntil } from "@/lib/format";
import {
  packageStatusLabel,
  type ActivatedPackage,
  type MemberPackagesPayload,
} from "@/lib/member-packages";
import { botTitleFromSlug } from "@/lib/bot-catalog";

function StatusPill({ status }: { status: ActivatedPackage["status"] }) {
  const styles =
    status === "active"
      ? "border-emerald-200 bg-emerald-50 text-emerald-800"
      : status === "expired"
        ? "border-[var(--color-border)] bg-[var(--color-muted)] text-[var(--color-muted-foreground)]"
        : "border-amber-500/35 bg-amber-500/10 text-amber-100";
  return (
    <span
      className={`rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${styles}`}
    >
      {packageStatusLabel(status)}
    </span>
  );
}

function PackageCard({ pkg }: { pkg: ActivatedPackage }) {
  const daysLeft = daysRemainingUntil(pkg.subscriptionEndsAt);

  return (
    <MintCard className="overflow-hidden !p-0" padding={false}>
      <div className="flex gap-3 p-3">
        <div className="w-[88px] shrink-0">
          <PlanBadgeVisual planSlug={pkg.slug} variant="dialog" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base font-extrabold text-[var(--color-foreground)]">
              {botTitleFromSlug(pkg.slug, pkg.name)}
            </h3>
            <StatusPill status={pkg.status} />
          </div>
          <p className="mt-0.5 text-[11px] text-[var(--color-muted-foreground)]">
            Activated {formatDateManila(pkg.purchasedAt)}
            {pkg.pricePhp > 0 && ` · ${formatPhp(pkg.pricePhp)}`}
          </p>
          {pkg.status === "active" && pkg.subscriptionEndsAt && (
            <p className="mt-1 text-xs text-brand-accent">
              Active · {daysLeft} day{daysLeft === 1 ? "" : "s"} left
            </p>
          )}
          <div className="mt-2 grid grid-cols-2 gap-2 text-left">
            <div className="rounded-lg border border-[var(--color-border)] bg-[var(--color-muted)]/60 px-2 py-1.5">
              <p className="text-[9px] uppercase text-[var(--color-muted-foreground)]">Earned*</p>
              <p className="text-sm font-bold text-[var(--color-foreground)]">
                {formatPhp(pkg.earnedInPeriod)}
              </p>
            </div>
            <div className="rounded-lg border border-[var(--color-border)] bg-[var(--color-muted)]/60 px-2 py-1.5">
              <p className="text-[9px] uppercase text-[var(--color-muted-foreground)]">Potential*</p>
              <p className="text-sm font-bold text-emerald-700">
                {formatPhp(pkg.totalPotential)}
              </p>
            </div>
          </div>
          <p className="mt-1 text-[10px] text-[var(--color-muted-foreground)]">
            Up to {formatPhp(pkg.dailyPotential)}/day output
          </p>
        </div>
      </div>
    </MintCard>
  );
}

export function PackagesView() {
  const [data, setData] = useState<MemberPackagesPayload | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/member/packages");
      if (res.ok) {
        setData((await res.json()) as MemberPackagesPayload);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      <MintHeader variant="title" title="My bot agents" />
      <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-4">
        <div className="mb-4 flex items-center gap-2">
          <Link
            href="/bots"
            className="rounded-full border border-[var(--color-border)] bg-[var(--color-card)] p-2 text-[var(--color-foreground)] shadow-sm"
          >
            <ChevronLeft className="h-4 w-4" />
          </Link>
          <p className="text-xs text-[var(--color-muted-foreground)]">Activated bots & earnings</p>
        </div>

        {loading && (
          <p className="text-center text-sm text-[var(--color-muted-foreground)]">Loading…</p>
        )}

        {data && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-4"
          >
            <MintCard>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--color-muted-foreground)]">
                Total potential output*
              </p>
              <p className="mt-1 text-3xl font-black text-[var(--color-foreground)]">
                {formatPhp(data.totalPotentialDisplay)}
              </p>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <div className="flex items-center gap-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-muted)]/60 px-3 py-2">
                  <Wallet className="h-4 w-4 text-emerald-600" />
                  <div>
                    <p className="text-[9px] uppercase text-[var(--color-muted-foreground)]">Earned (active)</p>
                    <p className="text-sm font-bold text-[var(--color-foreground)]">
                      {formatPhp(data.totalEarnedActivePeriod)}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-muted)]/60 px-3 py-2">
                  <TrendingUp className="h-4 w-4 text-violet-600" />
                  <div>
                    <p className="text-[9px] uppercase text-[var(--color-muted-foreground)]">Earned (all time)</p>
                    <p className="text-sm font-bold text-[var(--color-foreground)]">
                      {formatPhp(data.totalEarnedAllTime)}
                    </p>
                  </div>
                </div>
              </div>
            </MintCard>

            <section>
              <h2 className="mb-2 text-sm font-bold uppercase tracking-wide text-[var(--color-muted-foreground)]">
                Activated bots
              </h2>
              {data.packages.length === 0 ? (
                <MintCard className="text-center text-sm text-[var(--color-muted-foreground)]">
                  No bots yet.{" "}
                  <Link href="/bots" className="font-semibold text-brand-accent underline">
                    Bot showroom
                  </Link>
                </MintCard>
              ) : (
                <ul className="space-y-3">
                  {data.packages.map((pkg) => (
                    <li key={`${pkg.slug}-${pkg.purchasedAt}`}>
                      <PackageCard pkg={pkg} />
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <p className="text-center text-[10px] text-[var(--color-muted-foreground)]">
              *Displayed projections, not guaranteed earnings.
            </p>

            <Link href="/bots" className="block">
              <MintPrimaryButton>Upgrade or browse bots</MintPrimaryButton>
            </Link>
          </motion.div>
        )}
      </div>
    </div>
  );
}
