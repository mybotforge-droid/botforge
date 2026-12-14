"use client";

import Image from "next/image";
import { useCallback, useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  BarChart3,
  Bot,
  Layers,
  Plus,
  RefreshCw,
  Search,
  Zap,
} from "lucide-react";
import { MintHeader } from "@/components/mint/MintHeader";
import { BotCard, type BotCardModel } from "@/components/user-bots/BotCard";
import { CreateBotModal } from "@/components/user-bots/CreateBotModal";
import { formatPhp } from "@/lib/format";
import { cn } from "@/lib/utils";
import type {
  CatalogAvatar,
  CatalogBotType,
} from "@/lib/user-bots/queries";
import { USER_BOT_STATUS_LABELS } from "@/lib/user-bots/catalog";
import { BotsListLoader } from "@/components/user-bots/BotsListLoader";

type Summary = {
  totalBots: number;
  activeBots: number;
  totalBotCost: number;
  totalAccumulatedEarnings: number;
};

const emptyCatalog = { types: [] as CatalogBotType[], avatars: [] as CatalogAvatar[] };

export function BotsView() {
  const [bots, setBots] = useState<BotCardModel[]>([]);
  const [summary, setSummary] = useState<Summary>({
    totalBots: 0,
    activeBots: 0,
    totalBotCost: 0,
    totalAccumulatedEarnings: 0,
  });
  const [catalog, setCatalog] = useState(emptyCatalog);
  const [q, setQ] = useState("");
  const [typeSlug, setTypeSlug] = useState("all");
  const [status, setStatus] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({ catalog: "1" });
      if (q.trim()) params.set("q", q.trim());
      if (typeSlug !== "all") params.set("typeSlug", typeSlug);
      if (status !== "all") params.set("status", status);
      const res = await fetch(`/api/member/user-bots?${params}`);
      if (!res.ok) throw new Error("Failed to load bots");
      const data = (await res.json()) as {
        bots: BotCardModel[];
        summary: Summary;
        catalog: typeof emptyCatalog;
      };
      setBots(data.bots);
      setSummary(data.summary);
      setCatalog(data.catalog ?? emptyCatalog);
    } catch {
      setError("Could not load your bots. Try again.");
    } finally {
      setLoading(false);
    }
  }, [q, status, typeSlug]);

  useEffect(() => {
    void load();
  }, [load]);

  const typeOptions = useMemo(
    () => catalog.types.map((t) => ({ slug: t.slug, name: t.name })),
    [catalog.types],
  );

  return (
    <div className="my-bots-surface relative flex min-h-0 flex-1 flex-col pb-2">
      <MintHeader variant="title" title="My Bots" showProfile />

      <motion.div
        className="min-h-0 flex-1 overflow-y-auto px-4 pb-24 pt-3"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
      >
        <p className="text-sm leading-relaxed text-[var(--mybots-muted)]">
          Create, manage, and monitor your automation bots that generate income
          for you.
        </p>

        <div className="mt-4 grid grid-cols-[minmax(0,1fr)_7.5rem] gap-3 sm:grid-cols-[minmax(0,1fr)_8.75rem]">
          <motion.div
            className="my-bots-card flex min-h-[7.5rem] items-center gap-3 border-violet-100 bg-[var(--mybots-accent-panel)] p-3.5 sm:gap-4 sm:p-4"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <div
              className="relative h-16 w-16 shrink-0 sm:h-[4.5rem] sm:w-[4.5rem]"
              aria-hidden
            >
              <Image
                src="/assets/bot-earnings-mascot.png"
                alt=""
                width={72}
                height={72}
                className="h-full w-full object-contain object-center drop-shadow-[0_6px_14px_rgba(79,70,229,0.22)]"
              />
            </div>
            <p className="text-[13px] leading-snug text-[var(--mybots-text)] sm:text-sm">
              Your active bots generate income{" "}
              <span className="font-bold text-violet-700">
                every 11:59 PM (Manila Time, GMT+8)
              </span>{" "}
              and will be added to your earnings automatically.
            </p>
          </motion.div>

          <motion.button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="flex flex-col items-center justify-center gap-2 rounded-2xl bg-brand-gradient px-2 py-3.5 text-white shadow-lg transition active:scale-[0.98]"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.03 }}
          >
            <div className="flex flex-col items-center gap-1">
              <div className="relative h-11 w-11 shrink-0 drop-shadow-[0_4px_12px_rgba(0,0,0,0.25)]">
                <Image
                  src="/assets/Glowing Neon Robot Avatar.png"
                  alt=""
                  fill
                  className="object-contain"
                  sizes="44px"
                  draggable={false}
                />
              </div>
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/25 ring-1 ring-white/30">
                <Plus className="h-5 w-5" strokeWidth={2.5} />
              </span>
            </div>
            <span className="text-center">
              <span className="block text-sm font-bold leading-tight">
                Forge Bot
              </span>
              <span className="mt-1 block text-[10px] font-medium leading-snug text-white/90">
                Create a new bot and start earning.
              </span>
            </span>
          </motion.button>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3">
          {(
            [
              {
                label: "Total Bots",
                value: String(summary.totalBots),
                icon: Bot,
                iconClass: "bg-sky-50 text-sky-600",
              },
              {
                label: "Active Bots",
                value: String(summary.activeBots),
                icon: Zap,
                iconClass: "bg-emerald-50 text-emerald-600",
                badge:
                  summary.totalBots > 0 &&
                  summary.activeBots === summary.totalBots
                    ? "All Running"
                    : undefined,
              },
              {
                label: "Total Bot Cost",
                value: formatPhp(summary.totalBotCost),
                icon: Layers,
                iconClass: "bg-violet-50 text-violet-600",
              },
              {
                label: "Total Accumulated Earnings",
                value: formatPhp(summary.totalAccumulatedEarnings),
                icon: BarChart3,
                iconClass: "bg-violet-50 text-violet-600",
              },
            ] as const
          ).map((stat) => (
            <motion.div
              key={stat.label}
              className="my-bots-card p-3.5"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <div
                className={cn(
                  "flex h-9 w-9 items-center justify-center rounded-xl",
                  stat.iconClass,
                )}
              >
                <stat.icon className="h-[18px] w-[18px]" strokeWidth={2} />
              </div>
              <p className="mt-2.5 text-[11px] font-medium leading-tight text-[var(--mybots-muted)]">
                {stat.label}
              </p>
              <p className="mt-1 text-lg font-bold leading-tight">
                {stat.value}
              </p>
              {"badge" in stat && stat.badge ? (
                <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  {stat.badge}
                </span>
              ) : null}
            </motion.div>
          ))}
        </div>

        <div className="relative mt-4">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--mybots-muted)]" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search my bots…"
            className="w-full rounded-xl border border-[var(--mybots-border)] bg-white py-2.5 pl-9 pr-3 text-sm outline-none ring-violet-400 focus:ring-2"
          />
        </div>

        <motion.div
          className="mt-3 flex flex-wrap gap-2"
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.04 }}
        >
          <select
            value={typeSlug}
            onChange={(e) => setTypeSlug(e.target.value)}
            className="min-w-0 flex-1 rounded-lg border border-[var(--mybots-border)] bg-white px-3 py-2 text-xs font-medium"
          >
            <option value="all">All Bot Agent skills</option>
            {typeOptions.map((t) => (
              <option key={t.slug} value={t.slug}>
                {t.name}
              </option>
            ))}
          </select>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="min-w-0 flex-1 rounded-lg border border-[var(--mybots-border)] bg-white px-3 py-2 text-xs font-medium"
          >
            <option value="all">All statuses</option>
            {Object.entries(USER_BOT_STATUS_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </motion.div>

        {error ? (
          <div className="mt-4 flex items-center justify-between rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
            <span>{error}</span>
            <button
              type="button"
              onClick={() => void load()}
              className="inline-flex items-center gap-1 font-semibold"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Retry
            </button>
          </div>
        ) : null}

        {loading ? (
          <BotsListLoader className="mt-6" />
        ) : bots.length === 0 ? (
          <div className="my-bots-card mt-6 p-8 text-center">
            <p className="text-lg font-bold">No bots created yet.</p>
            <p className="mt-2 text-sm text-[var(--mybots-muted)]">
              Build your first automation bot and start managing your bots in
              one place.
            </p>
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-brand-gradient px-5 py-3 text-sm font-bold text-white"
            >
              <Plus className="h-4 w-4" />
              Create Your First Bot
            </button>
          </div>
        ) : (
          <motion.div
            className="mt-6 grid gap-3 sm:grid-cols-2"
            initial="hidden"
            animate="show"
            variants={{
              hidden: { opacity: 0 },
              show: {
                opacity: 1,
                transition: { staggerChildren: 0.05 },
              },
            }}
          >
            {bots.map((bot) => (
              <motion.div
                key={bot.id}
                variants={{
                  hidden: { opacity: 0, y: 10 },
                  show: { opacity: 1, y: 0 },
                }}
              >
                <BotCard bot={bot} />
              </motion.div>
            ))}
          </motion.div>
        )}
      </motion.div>

      <CreateBotModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        catalog={catalog}
        onCatalogRefresh={setCatalog}
        onCreated={() => void load()}
      />
    </div>
  );
}