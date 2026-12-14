import type { LucideIcon } from "lucide-react";
import {
  BarChart3,
  Bot,
  Code2,
  Keyboard,
  LayoutTemplate,
  Megaphone,
  PenLine,
  Ruler,
  ShoppingCart,
  Workflow,
} from "lucide-react";

/** UI-only icon map; pricing always comes from the database. */
export const BOT_TYPE_ICON_KEYS = [
  "keyboard",
  "megaphone",
  "layout",
  "blueprint",
  "candlestick",
  "sparkles",
  "shopping-cart",
  "workflow",
  "code",
] as const;

export type BotTypeIconKey = (typeof BOT_TYPE_ICON_KEYS)[number];

const ICONS: Record<BotTypeIconKey, LucideIcon> = {
  keyboard: Keyboard,
  megaphone: Megaphone,
  layout: LayoutTemplate,
  blueprint: Ruler,
  candlestick: BarChart3,
  sparkles: PenLine,
  "shopping-cart": ShoppingCart,
  workflow: Workflow,
  code: Code2,
};

export function iconForBotType(iconKey: string): LucideIcon {
  if (iconKey in ICONS) {
    return ICONS[iconKey as BotTypeIconKey];
  }
  return Bot;
}

export const USER_BOT_STATUS_LABELS: Record<string, string> = {
  active: "Active",
  paused: "Paused",
  completed: "Completed",
  inactive: "Inactive",
};