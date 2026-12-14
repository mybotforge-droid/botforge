import type { PlanSlug, SubscriptionPlan } from "./plans";
import { SUBSCRIPTION_PLANS } from "./plans";

export type BotCategoryId = "starter" | "advanced" | "premium";

export type BotCategory = {
  id: BotCategoryId;
  label: string;
  chipLabel: string;
  tierMin: number;
  tierMax: number;
  /** Sample plan slug for chip 3D thumb */
  sampleSlug: PlanSlug;
};

export const BOT_CATEGORIES: BotCategory[] = [
  {
    id: "starter",
    label: "Starter bots",
    chipLabel: "Starter bots",
    tierMin: 1,
    tierMax: 2,
    sampleSlug: "elite",
  },
  {
    id: "advanced",
    label: "Advance bots",
    chipLabel: "Advance bots",
    tierMin: 3,
    tierMax: 5,
    sampleSlug: "premium",
  },
  {
    id: "premium",
    label: "Premium bots",
    chipLabel: "Premium bots",
    tierMin: 6,
    tierMax: 9,
    sampleSlug: "executive_pro",
  },
];

const BOT_NAMES: Record<number, string> = {
  1: "Sprout",
  2: "Scout",
  3: "Courier",
  4: "Builder",
  5: "Mechanic",
  6: "Navigator",
  7: "Guardian",
  8: "Captain",
  9: "Commander",
};

export function botDisplayName(plan: SubscriptionPlan): string {
  if (plan.tierNumber != null && BOT_NAMES[plan.tierNumber]) {
    return BOT_NAMES[plan.tierNumber];
  }
  return plan.name;
}

export function botTitleFromSlug(slug: PlanSlug | string, fallbackName?: string): string {
  const plan = SUBSCRIPTION_PLANS.find((p) => p.slug === slug);
  if (plan) return botTitle(plan);
  return fallbackName ?? String(slug);
}

export function botTitle(plan: SubscriptionPlan): string {
  const name = botDisplayName(plan);
  if (plan.tierNumber != null) {
    return `${name} · L${plan.tierNumber}`;
  }
  return name;
}

export function plansInCategory(categoryId: BotCategoryId): SubscriptionPlan[] {
  const cat = BOT_CATEGORIES.find((c) => c.id === categoryId)!;
  return SUBSCRIPTION_PLANS.filter(
    (p) =>
      p.pricePhp > 0 &&
      p.tierNumber != null &&
      p.tierNumber >= cat.tierMin &&
      p.tierNumber <= cat.tierMax,
  ).sort((a, b) => (a.tierNumber ?? 0) - (b.tierNumber ?? 0));
}

export function worksDaysLabel(days: number): string {
  return `Works ${days} days`;
}