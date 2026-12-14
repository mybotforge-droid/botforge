"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Bot, Plus } from "lucide-react";
import { HomeAccordionSection } from "@/components/home/HomeAccordionSection";
import { PhysicsTags, type PhysicsTagItem } from "@/components/ui/physics-tags";
import { cn } from "@/lib/utils";
import { BotsListLoader } from "@/components/user-bots/BotsListLoader";
import type { BotCardModel } from "@/components/user-bots/BotCard";

const TAG_ACCENTS = [
  "bg-white text-[#17233d] shadow-md ring-[var(--color-border)]",
  "bg-[#f0edff] text-violet-800 shadow-md ring-violet-200",
  "bg-white text-[#17233d] shadow-md ring-[var(--color-border)]",
  "bg-indigo-50 text-indigo-900 shadow-md ring-indigo-200",
  "bg-white text-[#17233d] shadow-md ring-[var(--color-border)]",
  "bg-violet-600 text-white shadow-md ring-violet-500",
];

const FALLBACK_AVATAR = "/assets/Glowing%20Neon%20Robot%20Avatar.png";

type Props = {
  bots: BotCardModel[];
  loading: boolean;
  /** Home: link to /bots; My Bots page: open create modal */
  onCreate?: () => void;
  variant?: "home" | "page";
};

export function MyBotsPhysicsSection({
  bots,
  loading,
  onCreate,
  variant = "page",
}: Props) {
  const [open, setOpen] = useState(false);

  const physicsItems = useMemo((): PhysicsTagItem[] => {
    return bots.map((bot, i) => ({
      id: bot.id,
      label: bot.botName,
      imageUrl: bot.avatar.imageUrl || FALLBACK_AVATAR,
      className: TAG_ACCENTS[i % TAG_ACCENTS.length],
    }));
  }, [bots]);

  const pileKey = bots.map((b) => b.id).join(",");

  const isHome = variant === "home";

  const subtitle = loading
    ? "Loading your bots"
    : bots.length === 0
      ? "No bots yet — create one to start"
      : `${bots.length} bot${bots.length === 1 ? "" : "s"} — drag and toss below`;

  const body = (
    <div
      className={cn(
        "relative",
        isHome ? "bg-[var(--color-card)]" : "bg-[#f8fafd]",
      )}
    >
      {loading ? (
        <div className="p-4">
          <BotsListLoader className="min-h-[min(22rem,52vw)]" />
        </div>
      ) : bots.length === 0 ? (
        <div className="px-4 py-10 text-center">
          <div className="relative mx-auto h-16 w-16">
            <Image
              src="/assets/Glowing Neon Robot Avatar.png"
              alt=""
              fill
              className="object-contain"
              sizes="64px"
            />
          </div>
          <p
            className={cn(
              "mt-3 text-sm font-semibold",
              isHome
                ? "text-[var(--color-foreground)]"
                : "text-[var(--mybots-text)]",
            )}
          >
            No bots created yet.
          </p>
          {isHome ? (
            <Link
              href="/bots"
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-brand-gradient px-4 py-2.5 text-sm font-bold text-white"
            >
              <Plus className="h-4 w-4" />
              Create Your First Bot
            </Link>
          ) : (
            <button
              type="button"
              onClick={onCreate}
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-brand-gradient px-4 py-2.5 text-sm font-bold text-white"
            >
              <Plus className="h-4 w-4" />
              Create Your First Bot
            </button>
          )}
        </div>
      ) : (
        <PhysicsTags
          key={pileKey}
          items={physicsItems}
          gravity={0.9}
          bounce={0.4}
          className={cn(
            "h-[min(22rem,56vw)] min-h-[17rem] w-full",
            isHome ? "touch-none" : "touch-pan-y",
          )}
          tagClassName="flex items-center gap-2 rounded-full py-1 pl-1 pr-3.5 text-sm font-semibold md:pr-4 md:text-base"
        >
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center px-4">
            <p className="text-center text-[11px] font-medium text-[var(--color-muted-foreground)]">
              <span
                data-solid
                className="inline-block rounded-full bg-[var(--color-card)] px-3 py-1 shadow-sm ring-1 ring-[var(--color-border)]"
              >
                drag and toss mybots
              </span>
            </p>
          </div>
        </PhysicsTags>
      )}
    </div>
  );

  if (isHome) {
    return (
      <HomeAccordionSection
        icon={Bot}
        title="My Bots"
        subtitle={subtitle}
        open={open}
        onToggle={() => setOpen((v) => !v)}
      >
        {body}
      </HomeAccordionSection>
    );
  }

  return (
    <section className="my-bots-card mt-4 overflow-hidden">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className={cn(
          "flex w-full cursor-pointer items-center gap-3 border-b border-[var(--mybots-border)] px-4 py-3.5 text-left outline-none transition-colors hover:bg-[#f3f6fc]/80 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-violet-400",
          !open && "border-b-0",
        )}
      >
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-sm">
          <Bot className="h-5 w-5" strokeWidth={2.25} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold text-[var(--mybots-text)]">My Bots</p>
          <p className="text-xs text-[var(--mybots-muted)]">{subtitle}</p>
        </div>
      </button>
      {open ? body : null}
    </section>
  );
}