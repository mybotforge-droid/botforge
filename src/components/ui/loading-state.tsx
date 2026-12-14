"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import styles from "./loading-state.module.css";

/**
 * Pixel-grid loader from [21st loading-state](https://21st.dev/@theshanelevine/components/loading-state).
 */

const chevron = Array.from({ length: 9 }, (_, i) => {
  const r = Math.floor(i / 3);
  const c = i % 3;
  return (c + Math.abs(r - 1)) * 90;
});

const ORBIT_ORDER = [0, 1, 2, 5, 8, 7, 6, 3];
const orbit = Array.from({ length: 9 }, (_, i) => {
  const k = ORBIT_ORDER.indexOf(i);
  return k === -1 ? null : k * 110;
});

const PATTERNS = {
  Drive: { delays: chevron, dur: 650, round: false },
  Dots: { delays: chevron, dur: 650, round: true },
  Orbit: { delays: orbit, dur: 950, round: false },
} as const;

export type LoadingStateVariant = keyof typeof PATTERNS;

function useElapsed(resetKey?: string | number) {
  const [ds, setDs] = useState(0);
  useEffect(() => {
    setDs(0);
    const t = setInterval(() => setDs((d) => d + 1), 100);
    return () => clearInterval(t);
  }, [resetKey]);
  const total = ds / 10;
  if (total < 60) return `${total.toFixed(1)}s`;
  return `${Math.floor(total / 60)}m ${(total % 60).toFixed(1)}s`;
}

type Props = {
  label?: string;
  variant?: LoadingStateVariant;
  className?: string;
  /** Resets the elapsed timer when the active phase changes. */
  resetKey?: string | number;
  showTimer?: boolean;
};

export function LoadingState({
  label = "Loading",
  variant = "Dots",
  className,
  resetKey,
  showTimer = true,
}: Props) {
  const elapsed = useElapsed(resetKey);
  const { delays, dur, round } = PATTERNS[variant];

  return (
    <div
      className={cn("flex w-fit max-w-full items-center gap-2.5", className)}
      role="status"
      aria-live="polite"
      aria-label={`${label}, ${showTimer ? elapsed : "in progress"}`}
    >
      <span aria-hidden className={styles.grid}>
        {delays.map((d, i) => (
          <span
            key={i}
            className={cn(
              styles.cell,
              round ? styles.cellRound : styles.cellSquare,
              d !== null && styles.cellAnimated,
            )}
            style={
              d === null
                ? { opacity: 0.07 }
                : {
                    opacity: 0.15,
                    animationDuration: `${dur}ms`,
                    animationDelay: `${d}ms`,
                  }
            }
          />
        ))}
      </span>
      <span className={cn(styles.label, "min-w-0 shrink")}>{label}</span>
      {showTimer ? (
        <span className={cn(styles.timer, "shrink-0")}>{elapsed}</span>
      ) : null}
    </div>
  );
}