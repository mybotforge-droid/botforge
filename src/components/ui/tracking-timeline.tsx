"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { Check, Circle, CircleDot } from "lucide-react";
import { cn } from "@/lib/utils";

export interface TimelineItem {
  id: string | number;
  title: string;
  date: string;
  status: "completed" | "in-progress" | "pending";
  icon?: React.ReactNode;
  /** When set, overrides default status-based circle background (use with tinted icons). */
  iconNodeClass?: string;
  subtitle?: string;
  amount?: string;
  amountTone?: "positive" | "negative" | "neutral";
}

interface TrackingTimelineProps {
  items: TimelineItem[];
  className?: string;
}

const StatusIcon = ({
  status,
  customIcon,
}: {
  status: TimelineItem["status"];
  customIcon?: React.ReactNode;
}) => {
  // Custom icons should use status-aware contrast (see historyTimelineIcon).
  if (customIcon) return <>{customIcon}</>;

  switch (status) {
    case "completed":
      return <Check className="h-4 w-4 text-white" strokeWidth={2.5} />;
    case "in-progress":
      return <CircleDot className="h-4 w-4 text-indigo-600" strokeWidth={2.5} />;
    default:
      return <Circle className="h-4 w-4 text-slate-300" strokeWidth={2} />;
  }
};

const amountToneClass: Record<NonNullable<TimelineItem["amountTone"]>, string> = {
  positive: "text-emerald-600",
  negative: "text-rose-600",
  neutral: "text-[var(--color-foreground)]",
};

export function TrackingTimeline({ items, className }: TrackingTimelineProps) {
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: { staggerChildren: 0.08 },
    },
  };

  const itemVariants = {
    hidden: { y: 12, opacity: 0 },
    visible: { y: 0, opacity: 1 },
  };

  if (items.length === 0) {
    return null;
  }

  return (
    <motion.ol
      className={cn("relative space-y-0", className)}
      initial="hidden"
      animate="visible"
      variants={containerVariants}
    >
      {items.map((item, index) => (
        <motion.li
          key={item.id}
          className="relative flex gap-3 pb-6 last:pb-0"
          variants={itemVariants}
          aria-current={item.status === "in-progress" ? "step" : undefined}
        >
          <div className="flex w-8 shrink-0 flex-col items-center">
            <span
              className={cn(
                "relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 shadow-sm",
                item.iconNodeClass
                  ? cn("border-[var(--color-card)]", item.iconNodeClass)
                  : {
                      "border-[var(--color-card)] bg-gradient-to-br from-indigo-500 to-violet-600":
                        item.status === "completed",
                      "border-indigo-300 bg-indigo-50": item.status === "in-progress",
                      "border-[var(--color-card)] bg-[var(--color-muted)]":
                        item.status === "pending",
                    },
              )}
            >
              {item.status === "in-progress" ? (
                <span className="absolute inset-0 animate-ping rounded-full bg-indigo-400/35" />
              ) : null}
              <StatusIcon status={item.status} customIcon={item.icon} />
            </span>
            {index < items.length - 1 ? (
              <motion.div
                className="mt-1 w-px flex-1 min-h-[1.5rem] bg-[var(--color-border)]"
                aria-hidden
              />
            ) : null}
          </div>

          <div className="min-w-0 flex flex-1 items-start justify-between gap-3 pt-0.5">
            <div className="min-w-0 flex-1">
              <h3
                className={cn("text-sm font-semibold", {
                  "text-[var(--color-foreground)]": item.status !== "pending",
                  "text-[var(--color-muted-foreground)]": item.status === "pending",
                })}
              >
                {item.title}
              </h3>
              {item.subtitle ? (
                <p className="mt-0.5 text-xs text-[var(--color-muted-foreground)]">{item.subtitle}</p>
              ) : null}
              <time
                className={cn("mt-1 block text-xs text-[var(--color-muted-foreground)]", {
                  "font-medium text-indigo-600": item.status === "in-progress",
                })}
              >
                {item.date}
              </time>
            </div>
            {item.amount ? (
              <p
                className={cn(
                  "shrink-0 font-mono text-sm font-bold tabular-nums",
                  amountToneClass[item.amountTone ?? "neutral"],
                )}
              >
                {item.amount}
              </p>
            ) : null}
          </div>
        </motion.li>
      ))}
    </motion.ol>
  );
}

export default TrackingTimeline;