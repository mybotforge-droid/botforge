import Image from "next/image";
import Link from "next/link";
import { CalendarDays, Coins, TrendingUp } from "lucide-react";
import { formatPhp, formatDateManila } from "@/lib/format";
import { BotStatusChip } from "@/components/user-bots/BotStatusChip";
import { iconForBotType } from "@/lib/user-bots/catalog";

export type BotCardModel = {
  id: string;
  botName: string;
  status: string;
  purchasePrice: number;
  dailyEarnings: number;
  accumulatedEarnings: number;
  createdAt: string;
  type: { name: string; icon: string };
  avatar: { imageUrl: string; name: string };
};

export function BotCard({ bot }: { bot: BotCardModel }) {
  const TypeIcon = iconForBotType(bot.type.icon);

  return (
    <article className="my-bots-card flex flex-col gap-4 p-4">
      <div className="flex items-start gap-3">
        <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-2xl border border-[var(--mybots-border)] bg-white p-1">
          <Image
            src={bot.avatar.imageUrl}
            alt={bot.avatar.name}
            fill
            className="object-contain"
            sizes="56px"
          />
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-base font-bold text-[var(--mybots-text)]">
            {bot.botName}
          </h3>
          <p className="mt-0.5 flex items-center gap-1.5 text-xs text-[var(--mybots-muted)]">
            <TypeIcon className="h-3.5 w-3.5 text-violet-600" />
            {bot.type.name}
          </p>
          <div className="mt-2">
            <BotStatusChip status={bot.status} />
          </div>
        </div>
      </div>

      <dl className="grid grid-cols-2 gap-3 text-xs">
        <div>
          <dt className="flex items-center gap-1 text-[var(--mybots-muted)]">
            <Coins className="h-3.5 w-3.5" />
            Bot cost
          </dt>
          <dd className="mt-1 font-semibold">{formatPhp(bot.purchasePrice)}</dd>
        </div>
        <div>
          <dt className="flex items-center gap-1 text-[var(--mybots-muted)]">
            <TrendingUp className="h-3.5 w-3.5 text-[var(--mybots-success)]" />
            Daily Earnings
          </dt>
          <dd className="mt-1 font-semibold text-[var(--mybots-success)]">
            {formatPhp(bot.dailyEarnings)}
          </dd>
        </div>
        <div>
          <dt className="text-[var(--mybots-muted)]">Accumulated</dt>
          <dd className="mt-1 font-semibold">
            {formatPhp(bot.accumulatedEarnings)}
          </dd>
        </div>
        <div>
          <dt className="flex items-center gap-1 text-[var(--mybots-muted)]">
            <CalendarDays className="h-3.5 w-3.5" />
            Created
          </dt>
          <dd className="mt-1 font-semibold">
            {formatDateManila(bot.createdAt)}
          </dd>
        </div>
      </dl>

      <Link
        href={`/bots/${bot.id}`}
        className="mt-auto inline-flex items-center justify-center rounded-xl border border-[var(--mybots-border)] bg-white py-2.5 text-sm font-semibold text-violet-700 transition hover:bg-[var(--mybots-accent-panel)]"
      >
        View Details
      </Link>
    </article>
  );
}