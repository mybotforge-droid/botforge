"use client";

import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import {
  ArrowUpRight,
  BadgePercent,
  Bot,
  CircleDollarSign,
  Gift,
  Play,
  Undo2,
  Users,
  Wallet,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { TimelineItem } from "@/components/ui/tracking-timeline";

const ENTRY_ICON: Record<string, LucideIcon> = {
  user_bot_purchase: Bot,
  starpago_deposit: Wallet,
  signup_bonus: Gift,
  withdrawal_request: ArrowUpRight,
  withdrawal_refund: Undo2,
  referral_ad: Users,
  referral_upgrade: Gift,
  agent_sale: BadgePercent,
  drama_episode: Bot,
  ad_reward: Play,
};

/** Light node + vivid stroke — avoids white-on-white when gradient utilities are absent. */
const ENTRY_APPEARANCE: Record<string, { icon: string; node: string }> = {
  user_bot_purchase: {
    icon: "text-[#6d28d9]",
    node: "border-[#ddd6fe] bg-[#ede9fe]",
  },
  starpago_deposit: {
    icon: "text-[#1d4ed8]",
    node: "border-[#bfdbfe] bg-[#dbeafe]",
  },
  signup_bonus: {
    icon: "text-[#0d9488]",
    node: "border-[#99f6e4] bg-[#ccfbf1]",
  },
  withdrawal_request: {
    icon: "text-[#be123c]",
    node: "border-[#fecdd3] bg-[#ffe4e6]",
  },
  withdrawal_refund: {
    icon: "text-[#0f766e]",
    node: "border-[#99f6e4] bg-[#ccfbf1]",
  },
  referral_ad: {
    icon: "text-[#c026d3]",
    node: "border-[#f5d0fe] bg-[#fae8ff]",
  },
  referral_upgrade: {
    icon: "text-[#c026d3]",
    node: "border-[#f5d0fe] bg-[#fae8ff]",
  },
  agent_sale: {
    icon: "text-[#c026d3]",
    node: "border-[#f5d0fe] bg-[#fae8ff]",
  },
  drama_episode: {
    icon: "text-[#15803d]",
    node: "border-[#bbf7d0] bg-[#dcfce7]",
  },
  ad_reward: {
    icon: "text-[#15803d]",
    node: "border-[#bbf7d0] bg-[#dcfce7]",
  },
};

const FALLBACK_APPEARANCE = {
  icon: "text-[#4f46e5]",
  node: "border-[#c7d2fe] bg-[#eef2ff]",
};

const IN_PROGRESS_NODE = "border-[#fcd34d] bg-[#fef3c7]";

export type HistoryTimelineAppearance = {
  icon: ReactNode;
  iconNodeClass: string;
};

export function historyTimelineAppearance(
  entryType: string,
  status: TimelineItem["status"],
): HistoryTimelineAppearance {
  const Icon = ENTRY_ICON[entryType] ?? CircleDollarSign;
  const base = ENTRY_APPEARANCE[entryType] ?? FALLBACK_APPEARANCE;
  const iconClass =
    status === "in-progress"
      ? "text-[#b45309]"
      : base.icon;

  const iconNodeClass =
    status === "in-progress"
      ? IN_PROGRESS_NODE
      : base.node;

  return {
    iconNodeClass,
    icon: (
      <Icon
        className={cn("relative z-10 h-4 w-4 shrink-0", iconClass)}
        strokeWidth={2.25}
        aria-hidden
      />
    ),
  };
}

/** @deprecated Prefer historyTimelineAppearance for node background classes. */
export function historyTimelineIcon(
  entryType: string,
  status: TimelineItem["status"],
): ReactNode {
  return historyTimelineAppearance(entryType, status).icon;
}