"use client";

import { Crown } from "lucide-react";
import { themeForPlan } from "@/lib/plan-themes";

type Props = {
  planSlug: string;
  /** Carousel hero vs compact confirm dialog. */
  variant?: "hero" | "dialog" | "thumb";
  className?: string;
};

export function PlanBadgeVisual({
  planSlug,
  variant = "hero",
  className,
}: Props) {
  const theme = themeForPlan(planSlug);
  const isThumb = variant === "thumb";
  const isDialog = variant === "dialog";

  const wrapClass =
    variant === "thumb"
      ? "h-full w-full"
      : variant === "dialog"
        ? "mx-auto aspect-square h-44 w-44 shrink-0"
        : "mx-auto h-64 w-full max-w-[280px]";

  const medallionClass = isThumb
    ? "h-10 w-10 rounded-xl"
    : isDialog
      ? "h-28 w-28 rounded-3xl"
      : "h-36 w-36 rounded-[2rem]";

  const iconSize = isThumb ? 18 : isDialog ? 36 : 48;

  return (
    <div
      className={`flex items-center justify-center rounded-2xl bg-gradient-to-b from-cyan-400/10 to-transparent ring-1 ring-emerald-500/15 ${variant === "dialog" ? "h-full w-full" : ""} ${wrapClass} ${className ?? ""}`}
    >
      <div
        className={`relative flex items-center justify-center bg-gradient-to-br ${theme.badgeGradient} ring-1 ring-white/20 ${medallionClass}`}
        style={{
          boxShadow: `0 0 ${isThumb ? 12 : 28}px ${theme.glow}`,
        }}
      >
        <div
          className="absolute inset-[3px] rounded-[inherit] ring-1 ring-inset ring-white/10"
          aria-hidden
        />
        <Crown
          className="relative drop-shadow-sm"
          size={iconSize}
          strokeWidth={1.75}
          style={{ color: theme.accent }}
        />
      </div>
    </div>
  );
}