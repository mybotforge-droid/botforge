"use client";

import { useId } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { LoadingState } from "@/components/ui/loading-state";
import { GlassRobotLoader } from "@/components/ui/glass-robot-loader";

const SPRING = { type: "spring" as const, duration: 0.7, bounce: 0 };
const QUICK = { type: "spring" as const, duration: 0.35, bounce: 0 };
const EASE_OUT = [0.23, 1, 0.32, 1] as const;

/** Active phases (duration excludes final “complete” row). */
export const BOT_FORGE_PHASES = [
  { label: "Training", durationMs: 30_000 },
  { label: "Forging bot", durationMs: 5_000 },
  { label: "Deploying", durationMs: 10_000 },
] as const;

export const BOT_FORGE_STEPS = [
  ...BOT_FORGE_PHASES.map((p) => ({ label: p.label })),
  { label: "Bot forging complete" },
] as const;

function Check({ size = 13 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 12 12"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <motion.path
        d="M2.6 6.3 4.9 8.6 9.4 3.6"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.3, ease: EASE_OUT }}
      />
    </svg>
  );
}

type Props = {
  current: number;
  /** 0–1 progress within the active step */
  stepProgress: number;
  avatarUrl?: string | null;
  avatarName?: string;
  className?: string;
};

function clamp01(n: number) {
  return Math.min(1, Math.max(0, n));
}

export function BotForgingProgress({
  current,
  stepProgress,
  avatarUrl,
  avatarName,
  className,
}: Props) {
  const uid = useId();
  const steps = BOT_FORGE_STEPS;
  const total = steps.length;
  const run = clamp01(stepProgress);
  const fill =
    total > 1
      ? clamp01(
          (Math.min(current, total - 1) + (current < total - 1 ? run : 0)) /
            (total - 1),
        )
      : current >= total
        ? 1
        : 0;

  const forgingBotPhaseIndex = 1;
  const inActiveForgePhase = current < total - 1;
  const heroLoaderLabel =
    current <= forgingBotPhaseIndex ? "Forging bot" : steps[current]?.label;

  return (
    <div className={cn("w-full overflow-x-hidden px-1 py-2", className)}>
      {inActiveForgePhase ? (
        <div className="mb-5 flex flex-col items-center gap-3">
          {avatarUrl ? (
            <motion.div
              className="relative h-14 w-14 overflow-hidden rounded-2xl border-2 border-violet-200 bg-white p-1.5 shadow-md"
              animate={{ scale: [1, 1.04, 1] }}
              transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
            >
              <Image
                src={avatarUrl}
                alt={avatarName ?? ""}
                fill
                className="object-contain"
                sizes="56px"
              />
            </motion.div>
          ) : null}
          <div className="flex w-full min-h-[11.5rem] items-center justify-center rounded-2xl bg-gradient-to-b from-slate-900 to-[#05060c] py-5">
            <GlassRobotLoader
              width={220}
              height={168}
              radius={56}
              label={heroLoaderLabel ?? "Forging bot"}
            />
          </div>
        </div>
      ) : null}

      <ol
        aria-label="Forging your bot"
        className="relative flex w-full flex-col gap-5"
      >
        <span
          aria-hidden
          className="absolute bottom-3.5 left-[13px] top-3.5 w-0.5 bg-[var(--mybots-border)]"
        >
          <motion.span
            className="absolute inset-0 origin-top bg-violet-600"
            initial={false}
            animate={{ scaleY: fill }}
            transition={SPRING}
          />
        </span>

        {steps.map((s, i) => {
          const state =
            current >= total
              ? "done"
              : i < current
                ? "done"
                : i === current
                  ? "active"
                  : "todo";

          return (
            <li
              key={`${uid}-${i}`}
              aria-current={state === "active" ? "step" : undefined}
              className="relative flex min-w-0 items-start gap-3"
            >
              <span className="relative z-10 grid size-7 shrink-0 place-items-center rounded-full bg-[var(--color-card)]">
                <motion.span
                  className={cn(
                    "absolute inset-0 rounded-full transition-colors duration-300",
                    state === "done"
                      ? i === total - 1
                        ? "bg-emerald-600"
                        : "bg-violet-600"
                      : "bg-[var(--color-card)] shadow-[inset_0_0_0_1.5px_var(--mybots-border)]",
                  )}
                  animate={{ scale: state === "active" ? 1.08 : 1 }}
                  transition={QUICK}
                />
                {state === "active" ? (
                  <svg
                    className="absolute inset-0 -rotate-90"
                    viewBox="0 0 28 28"
                    aria-hidden
                  >
                    <motion.circle
                      cx={14}
                      cy={14}
                      r={13}
                      fill="none"
                      strokeWidth={2}
                      strokeLinecap="round"
                      className="stroke-violet-600"
                      initial={{ pathLength: 0 }}
                      animate={{ pathLength: Math.max(0.02, run) }}
                      transition={SPRING}
                    />
                  </svg>
                ) : null}
                <span
                  className={cn(
                    "relative text-[12px] font-medium tabular-nums",
                    state === "done"
                      ? "text-white"
                      : state === "active"
                        ? "text-violet-700"
                        : "text-[var(--mybots-muted)]",
                  )}
                >
                  {state === "done" ? <Check /> : i + 1}
                </span>
              </span>
              <span className="min-w-0 flex-1 pt-0.5 pr-1">
                {state === "active" && i < total - 1 ? (
                  <motion.div
                    key={`active-${i}`}
                    className="max-w-full"
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.18 }}
                  >
                    <LoadingState
                      label={
                        i === forgingBotPhaseIndex ? "Forging bot" : s.label
                      }
                      variant="Dots"
                      resetKey={i}
                      className="w-full max-w-full flex-wrap"
                    />
                  </motion.div>
                ) : (
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.span
                      key={s.label}
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.18 }}
                      className={cn(
                        "block text-sm leading-snug transition-colors duration-300",
                        state === "todo"
                          ? "text-[var(--mybots-muted)]"
                          : state === "done" && i === total - 1
                            ? "font-semibold text-emerald-700"
                            : "font-semibold text-[var(--mybots-text)]",
                      )}
                    >
                      {s.label}
                    </motion.span>
                  </AnimatePresence>
                )}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}