"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Bot,
  Check,
  ChevronRight,
  Copy,
  Headphones,
  LogOut,
  Shield,
  User,
  Users,
  Wallet,
  ArrowUpRight,
} from "lucide-react";
import { MintHeader } from "@/components/mint/MintHeader";
import { AvatarPicker } from "@/components/member/AvatarPicker";
import { createClient } from "@/lib/supabase/client";
import { formatDateManila, formatPhp, daysRemainingUntil } from "@/lib/format";
import type { MemberReferralsPayload } from "@/lib/member-referrals";
import { cn } from "@/lib/utils";

type ProfileRow = {
  referral_code: string;
  display_name: string | null;
  avatar_url: string | null;
  plan_slug: string;
  trial_ends_at: string | null;
};

type WalletSlice = {
  deposit: number;
  withdrawal: number;
};

type BotFleet = {
  activeCount: number;
  nearestEndsAt: string | null;
};

function ActionTile({
  href,
  icon: Icon,
  label,
  description,
  accent,
}: {
  href: string;
  icon: typeof Bot;
  label: string;
  description: string;
  accent: string;
}) {
  return (
    <Link
      href={href}
      className="flex flex-col gap-2 rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-4 shadow-[0_6px_20px_rgba(15,23,42,0.05)] transition hover:border-violet-200 hover:shadow-[0_8px_24px_rgba(91,33,216,0.08)]"
    >
      <span
        className={cn(
          "flex h-10 w-10 items-center justify-center rounded-xl text-white",
          accent,
        )}
      >
        <Icon className="h-5 w-5" strokeWidth={2} />
      </span>
      <p className="text-sm font-semibold text-[var(--color-foreground)]">{label}</p>
      <p className="text-xs leading-snug text-[var(--color-muted-foreground)]">
        {description}
      </p>
    </Link>
  );
}

function SettingsRow({
  href,
  icon: Icon,
  title,
  subtitle,
}: {
  href: string;
  icon: typeof User;
  title: string;
  subtitle: string;
}) {
  return (
    <Link
      href={href}
      className="flex items-center gap-3 rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] px-4 py-3.5 shadow-sm transition hover:bg-violet-50/40"
    >
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
        <Icon className="h-[18px] w-[18px]" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-[var(--color-foreground)]">{title}</p>
        <p className="truncate text-xs text-[var(--color-muted-foreground)]">{subtitle}</p>
      </div>
      <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
    </Link>
  );
}

export function ProfileView() {
  const router = useRouter();
  const [profile, setProfile] = useState<ProfileRow | null>(null);
  const [wallet, setWallet] = useState<WalletSlice | null>(null);
  const [fleet, setFleet] = useState<BotFleet>({ activeCount: 0, nearestEndsAt: null });
  const [referrals, setReferrals] = useState<MemberReferralsPayload | null>(null);
  const [copied, setCopied] = useState(false);

  const load = useCallback(async () => {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    const [{ data: profileRow }, { data: walletRow }, { data: bots }] = await Promise.all([
      supabase
        .from("profiles")
        .select(
          "referral_code, display_name, avatar_url, plan_slug, trial_ends_at",
        )
        .eq("id", user.id)
        .single(),
      supabase
        .from("wallets")
        .select("deposit_balance, withdrawal_balance")
        .eq("user_id", user.id)
        .single(),
      supabase
        .from("user_bots")
        .select("ends_at, status")
        .eq("user_id", user.id)
        .eq("status", "active")
        .order("ends_at", { ascending: true }),
    ]);

    if (profileRow) setProfile(profileRow as ProfileRow);

    if (walletRow) {
      setWallet({
        deposit: Number(walletRow.deposit_balance),
        withdrawal: Number(walletRow.withdrawal_balance),
      });
    }

    const now = Date.now();
    const activeBots = (bots ?? []).filter(
      (b) => new Date(b.ends_at).getTime() > now,
    );
    setFleet({
      activeCount: activeBots.length,
      nearestEndsAt: activeBots[0]?.ends_at ?? null,
    });

    void fetch("/api/member/referrals")
      .then((res) => (res.ok ? res.json() : null))
      .then((payload: MemberReferralsPayload | null) => {
        if (payload) setReferrals(payload);
      });
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const networkSize = useMemo(() => {
    if (!referrals) return 0;
    const { l1, l2, l3 } = referrals.teamCounts;
    return l1 + l2 + l3;
  }, [referrals]);

  const trialDaysLeft = daysRemainingUntil(profile?.trial_ends_at);
  const isTrial = profile?.plan_slug === "trial";
  const botDaysLeft = daysRemainingUntil(fleet.nearestEndsAt);

  async function logout() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  async function copyReferralCode(value: string) {
    await navigator.clipboard.writeText(value);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="relative flex min-h-0 flex-1 flex-col bg-[var(--color-background)]">
      <MintHeader variant="title" title="Profile" />

      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 pb-8 pt-1">
        {/* Identity */}
        <section className="rounded-3xl border border-[var(--color-border)] bg-[var(--color-card)] p-4 shadow-[0_10px_40px_rgba(15,23,42,0.06)]">
          <div className="flex items-start gap-3">
            <AvatarPicker
              avatarUrl={profile?.avatar_url ?? null}
              onChange={(url) =>
                setProfile((p) => (p ? { ...p, avatar_url: url } : p))
              }
            />
            <div className="min-w-0 flex-1 pt-0.5">
              <h1 className="truncate text-xl font-bold text-[var(--color-foreground)]">
                {profile?.display_name?.trim() || "Member"}
              </h1>
              {profile?.referral_code ? (
                <button
                  type="button"
                  onClick={() =>
                    void copyReferralCode(profile.referral_code)
                  }
                  className="mt-1 text-left"
                >
                  <span className="block text-[10px] font-semibold uppercase tracking-wide text-[var(--color-muted-foreground)]">
                    Referral code
                  </span>
                  <span className="mt-0.5 flex items-center gap-1.5 font-mono text-sm tracking-wide text-[var(--color-foreground)]">
                    {profile.referral_code}
                    {copied ? (
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="h-3.5 w-3.5 text-[var(--color-muted-foreground)]" />
                    )}
                  </span>
                </button>
              ) : null}
              <div className="mt-2 flex flex-wrap items-center gap-2">
                {isTrial && trialDaysLeft > 0 ? (
                  <span className="rounded-full bg-sky-100 px-2.5 py-0.5 text-[11px] font-semibold text-sky-800">
                    Trial · {trialDaysLeft}d left
                  </span>
                ) : (
                  <span className="rounded-full bg-violet-100 px-2.5 py-0.5 text-[11px] font-semibold text-violet-800">
                    Botforge member
                  </span>
                )}
                <Link
                  href="/profile/account"
                  className="text-xs font-medium text-violet-600 underline-offset-2 hover:underline"
                >
                  Edit profile
                </Link>
              </div>
            </div>
          </div>

          <Link
            href="/wallet"
            className="mt-4 block rounded-2xl bg-gradient-to-br from-[#4f46e5] via-[#6366f1] to-[#7c3aed] px-4 py-3.5 text-white shadow-md transition hover:brightness-[1.02] active:scale-[0.99]"
          >
            <p className="text-[10px] font-medium uppercase tracking-wide text-white/80">
              Wallet balance
            </p>
            <p className="mt-0.5 text-xl font-bold tabular-nums">
              {formatPhp((wallet?.deposit ?? 0) + (wallet?.withdrawal ?? 0))}
            </p>
            <p className="mt-1 text-xs text-white/85">
              Top up, pay for bots, and withdraw from the same balance.
            </p>
          </Link>
        </section>

        {/* Fleet + team snapshot */}
        <section className="grid grid-cols-2 gap-2">
          <Link
            href="/bots"
            className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-3.5 shadow-sm"
          >
            <div className="flex items-center justify-between">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-100 text-violet-700">
                <Bot className="h-4 w-4" />
              </span>
              <ArrowUpRight className="h-4 w-4 text-slate-400" />
            </div>
            <p className="mt-2 text-2xl font-bold tabular-nums text-[var(--color-foreground)]">
              {fleet.activeCount}
            </p>
            <p className="text-xs font-medium text-[var(--color-muted-foreground)]">
              Active bots
            </p>
            {fleet.activeCount > 0 && fleet.nearestEndsAt ? (
              <p className="mt-1 text-[10px] text-violet-600">
                Next ends {formatDateManila(fleet.nearestEndsAt)}
                {botDaysLeft > 0 ? ` · ${botDaysLeft}d` : ""}
              </p>
            ) : (
              <p className="mt-1 text-[10px] text-violet-600">Forge your first bot</p>
            )}
          </Link>

          <Link
            href="/team"
            className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-3.5 shadow-sm"
          >
            <div className="flex items-center justify-between">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-fuchsia-100 text-fuchsia-700">
                <Users className="h-4 w-4" />
              </span>
              <ArrowUpRight className="h-4 w-4 text-slate-400" />
            </div>
            <p className="mt-2 text-2xl font-bold tabular-nums text-[var(--color-foreground)]">
              {networkSize}
            </p>
            <p className="text-xs font-medium text-[var(--color-muted-foreground)]">
              Team members
            </p>
            <p className="mt-1 text-[10px] text-fuchsia-600">
              {referrals?.teamTotalBots ?? 0} bots in network
            </p>
          </Link>
        </section>

        {/* Primary actions */}
        <section>
          <p className="mb-2 px-0.5 text-xs font-semibold uppercase tracking-wider text-[var(--color-muted-foreground)]">
            Quick actions
          </p>
          <div className="grid grid-cols-2 gap-2">
            <ActionTile
              href="/bots"
              icon={Bot}
              label="Bot showroom"
              description="Forge and manage agents"
              accent="bg-gradient-to-br from-violet-500 to-indigo-600"
            />
            <ActionTile
              href="/wallet"
              icon={Wallet}
              label="Wallet"
              description="Top up and activity"
              accent="bg-gradient-to-br from-blue-500 to-blue-700"
            />
            <ActionTile
              href="/wallet/withdrawals"
              icon={ArrowUpRight}
              label="Withdrawals"
              description="Cash out earnings"
              accent="bg-gradient-to-br from-emerald-500 to-teal-600"
            />
            <ActionTile
              href="/team"
              icon={Users}
              label="My team"
              description="Referrals and commissions"
              accent="bg-gradient-to-br from-fuchsia-500 to-pink-600"
            />
          </div>
        </section>

        {/* Account links */}
        <section className="space-y-2">
          <p className="mb-2 px-0.5 text-xs font-semibold uppercase tracking-wider text-[var(--color-muted-foreground)]">
            Account
          </p>
          <SettingsRow
            href="/profile/account"
            icon={User}
            title="Account information"
            subtitle="Name, email, and member details"
          />
          <SettingsRow
            href="/profile/security"
            icon={Shield}
            title="Security"
            subtitle="Password and sign-in"
          />
          <SettingsRow
            href="/profile/help"
            icon={Headphones}
            title="Help & support"
            subtitle="FAQs and contact"
          />
        </section>

        <button
          type="button"
          onClick={() => void logout()}
          className="flex w-full items-center justify-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 py-3 text-sm font-semibold text-rose-700 hover:bg-rose-100"
        >
          <LogOut className="h-4 w-4" />
          Sign out
        </button>
      </div>
    </div>
  );
}