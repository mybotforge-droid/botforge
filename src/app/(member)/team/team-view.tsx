"use client";

import Image from "next/image";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Check, Copy, Link2, Users } from "lucide-react";
import { motion } from "framer-motion";
import { MintHeader } from "@/components/mint/MintHeader";
import { BotforgePageLoader } from "@/components/member/BotforgePageLoader";
import { formatDateManila, formatPhp } from "@/lib/format";
import { formatMemberId } from "@/lib/member-id";
import { REFERRAL_LEVELS } from "@/lib/plans";
import type {
  MemberReferralsPayload,
  ReferralTeamMember,
} from "@/lib/member-referrals";
import { cn } from "@/lib/utils";
import { createClient } from "@/lib/supabase/client";
import { useMemberWalletRealtime } from "@/lib/use-member-wallet-realtime";

const BOTFORGE_AVATAR = "/assets/Glowing%20Neon%20Robot%20Avatar.png";

const TIER_STYLES = {
  L1: { chip: "bg-violet-600", ring: "ring-violet-200", tint: "bg-violet-50" },
  L2: { chip: "bg-fuchsia-600", ring: "ring-fuchsia-200", tint: "bg-fuchsia-50" },
  L3: { chip: "bg-amber-500", ring: "ring-amber-200", tint: "bg-amber-50" },
} as const;

const TEAM_TABS = ["L1", "L2", "L3"] as const;
type TeamTab = (typeof TEAM_TABS)[number];

function TeamMemberRow({ member }: { member: ReferralTeamMember }) {
  return (
    <li className="flex items-center gap-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-muted)]/30 px-3 py-2.5">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-violet-100 text-sm font-bold text-violet-700">
        {(member.displayName?.trim() || "M").charAt(0).toUpperCase()}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-[var(--color-foreground)]">
          {member.displayName?.trim() || "Member"}
        </p>
        <p className="text-xs text-[var(--color-muted-foreground)]">
          {formatMemberId(member.memberCode)} · Joined{" "}
          {formatDateManila(member.joinedAt)}
        </p>
      </div>
    </li>
  );
}

export function TeamView() {
  const [userId, setUserId] = useState<string | null>(null);
  const [data, setData] = useState<MemberReferralsPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [copiedLink, setCopiedLink] = useState(false);
  const [teamTab, setTeamTab] = useState<TeamTab>("L1");

  const load = useCallback(async (opts?: { silent?: boolean }) => {
    if (!opts?.silent) setLoading(true);
    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) setUserId(user.id);

      const res = await fetch("/api/member/referrals");
      if (res.ok) {
        setData((await res.json()) as MemberReferralsPayload);
      }
    } finally {
      if (!opts?.silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useMemberWalletRealtime(userId, () => {
    void load({ silent: true });
  });

  const networkSize = useMemo(() => {
    if (!data) return 0;
    return data.teamCounts.l1 + data.teamCounts.l2 + data.teamCounts.l3;
  }, [data]);

  const teamLists = useMemo(() => {
    if (!data) return { L1: [], L2: [], L3: [] } as Record<TeamTab, ReferralTeamMember[]>;
    return {
      L1: data.l1Team,
      L2: data.l2Team ?? [],
      L3: data.l3Team ?? [],
    };
  }, [data]);

  const teamCounts = useMemo(() => {
    if (!data) return { L1: 0, L2: 0, L3: 0 };
    return {
      L1: data.teamCounts.l1,
      L2: data.teamCounts.l2,
      L3: data.teamCounts.l3,
    };
  }, [data]);

  async function copyInviteLink(url: string) {
    await navigator.clipboard.writeText(url);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  }

  return (
    <div className="relative flex min-h-0 flex-1 flex-col pb-2">
      <MintHeader variant="title" title="My team" />

      <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-8">
        {loading && !data ? (
          <BotforgePageLoader subtitle="Fetching your team…" />
        ) : data ? (
          <motion.div
            className="space-y-5"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <section
              className="relative overflow-hidden rounded-3xl px-5 py-6 text-white shadow-[0_16px_40px_rgba(79,70,229,0.25)]"
              style={{
                background:
                  "linear-gradient(135deg, #4f46e5 0%, #7c3aed 55%, #a855f7 100%)",
              }}
            >
              <div
                className="pointer-events-none absolute -right-8 -top-8 h-40 w-40 rounded-full bg-white/15 blur-2xl"
                aria-hidden
              />
              <div className="relative flex items-center gap-4">
                <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-2xl border-2 border-white/30 bg-white/10 p-1.5">
                  <Image
                    src={BOTFORGE_AVATAR}
                    alt=""
                    fill
                    className="object-contain"
                    sizes="80px"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold uppercase tracking-wide text-white/80">
                    Your network
                  </p>
                  <p className="text-4xl font-extrabold tabular-nums leading-none">
                    {networkSize}
                  </p>
                  <p className="mt-1 text-sm text-white/85">
                    members across L1–L3
                  </p>
                </div>
              </div>
              <div className="relative mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {[
                  { label: "Direct (L1)", value: String(data.teamCounts.l1) },
                  { label: "Level 2", value: String(data.teamCounts.l2) },
                  { label: "Level 3", value: String(data.teamCounts.l3) },
                  {
                    label: "Bots activated",
                    value: String(data.teamTotalBots ?? 0),
                  },
                ].map((s) => (
                  <div
                    key={s.label}
                    className="rounded-2xl border border-white/20 bg-white/10 px-3 py-2.5 backdrop-blur-sm"
                  >
                    <p className="text-[10px] font-medium text-white/75">
                      {s.label}
                    </p>
                    <p className="text-lg font-extrabold tabular-nums">{s.value}</p>
                  </div>
                ))}
              </div>
            </section>

            <section className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-4 shadow-sm">
              <div className="flex items-center gap-2">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-100 text-violet-700">
                  <Users className="h-4 w-4" />
                </span>
                <div>
                  <h2 className="text-sm font-bold text-[var(--color-foreground)]">
                    Commission earned
                  </h2>
                  <p className="text-2xl font-extrabold tabular-nums text-violet-700">
                    {formatPhp(data.totalEarnings)}
                  </p>
                </div>
              </div>
              <motion.div
                className="mt-4 grid grid-cols-3 gap-2"
                initial="hidden"
                animate="show"
                variants={{
                  hidden: {},
                  show: { transition: { staggerChildren: 0.06 } },
                }}
              >
                {REFERRAL_LEVELS.map((level) => {
                  const style = TIER_STYLES[level.key];
                  const earned =
                    data.earningsByLevel[level.key as keyof typeof data.earningsByLevel] ?? 0;
                  const titles: Record<string, string> = {
                    L1: "Direct",
                    L2: "Level 2",
                    L3: "Level 3",
                  };
                  return (
                    <motion.div
                      key={level.key}
                      variants={{
                        hidden: { opacity: 0, y: 6 },
                        show: { opacity: 1, y: 0 },
                      }}
                      className={cn(
                        "rounded-2xl p-3 ring-1",
                        style.tint,
                        style.ring,
                      )}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span
                          className={cn(
                            "rounded-md px-1.5 py-0.5 text-[10px] font-bold text-white",
                            style.chip,
                          )}
                        >
                          {level.key}
                        </span>
                        <span className="text-xs font-bold text-[var(--color-foreground)]">
                          {(level.rate * 100).toFixed(0)}%
                        </span>
                      </div>
                      <p className="mt-2 text-[10px] font-medium text-[var(--color-muted-foreground)]">
                        {titles[level.key]}
                      </p>
                      <p className="text-sm font-extrabold tabular-nums">
                        {formatPhp(earned)}
                      </p>
                    </motion.div>
                  );
                })}
              </motion.div>
            </section>

            <section className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-4 shadow-sm">
              <h2 className="text-sm font-bold text-[var(--color-foreground)]">
                Team members
              </h2>
              <div
                className="mt-3 grid grid-cols-3 gap-1 rounded-xl bg-[var(--color-muted)]/60 p-1"
                role="tablist"
                aria-label="Referral level"
              >
                {TEAM_TABS.map((tab) => {
                  const active = teamTab === tab;
                  const style = TIER_STYLES[tab];
                  return (
                    <button
                      key={tab}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setTeamTab(tab)}
                      className={cn(
                        "rounded-lg px-2 py-2 text-center text-xs font-semibold transition",
                        active
                          ? "bg-[var(--color-card)] text-[var(--color-foreground)] shadow-sm"
                          : "text-[var(--color-muted-foreground)]",
                      )}
                    >
                      <span
                        className={cn(
                          "mr-1 inline-flex rounded px-1 py-0.5 text-[10px] font-bold text-white",
                          active ? style.chip : "bg-slate-400",
                        )}
                      >
                        {tab}
                      </span>
                      {teamCounts[tab]}
                    </button>
                  );
                })}
              </div>

              <ul className="mt-3 space-y-2" role="tabpanel">
                {teamLists[teamTab].length === 0 ? (
                  <li className="rounded-xl border border-dashed border-[var(--color-border)] py-8 text-center text-sm text-[var(--color-muted-foreground)]">
                    No {teamTab} members yet.
                  </li>
                ) : (
                  teamLists[teamTab].map((member) => (
                    <TeamMemberRow key={member.memberCode} member={member} />
                  ))
                )}
              </ul>
              {teamCounts[teamTab] > teamLists[teamTab].length ? (
                <p className="mt-2 text-center text-[10px] text-[var(--color-muted-foreground)]">
                  Showing latest {teamLists[teamTab].length} of {teamCounts[teamTab]}
                </p>
              ) : null}
            </section>

            <section className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-4 shadow-sm">
                <button
                  type="button"
                  onClick={() => void copyInviteLink(data.inviteUrl)}
                  className="flex w-full items-center gap-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-muted)]/40 px-3 py-2.5 text-left"
                >
                  <Link2 className="h-4 w-4 shrink-0 text-slate-400" />
                  <span className="min-w-0 flex-1 break-all text-xs font-medium text-[var(--color-foreground)]">
                    {data.inviteUrl}
                  </span>
                  <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-violet-600">
                    {copiedLink ? (
                      <>
                        <Check className="h-3.5 w-3.5" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        Copy
                      </>
                    )}
                  </span>
                </button>
            </section>

            <p className="rounded-xl border border-dashed border-[var(--color-border)] bg-[var(--color-muted)]/40 px-4 py-3 text-center text-[11px] leading-relaxed text-[var(--color-muted-foreground)]">
              Commissions apply when your team forges bots (activation purchases),
              not on deposit top-ups alone.{" "}
              {REFERRAL_LEVELS.map((l) => `${l.key} ${(l.rate * 100).toFixed(0)}%`).join(" · ")}.
            </p>
          </motion.div>
        ) : (
          <p className="py-10 text-center text-sm text-rose-500">
            Could not load team data.
          </p>
        )}
      </div>
    </div>
  );
}