"use client";

import { cn } from "@/lib/utils";
import {
  KOLAM_LAP_MS,
  KOLAM_WARM_SEED7,
} from "@/components/ui/loader-utils/kolam-warm-seed7";
import styles from "./loader-skins.module.css";

export type Motion = "still" | "ambient";

export type SkinProps = {
  motion: Motion;
  visible: boolean;
};

export function QuietSkin({ motion }: SkinProps) {
  return (
    <span aria-hidden className={styles.artQuiet}>
      {[0, 1, 2].map((i) => (
        <i
          key={i}
          className={cn(
            styles.quietDot,
            motion === "ambient" && styles.quietDotPulse,
          )}
          style={
            motion === "ambient"
              ? { animationDelay: `${i * 300}ms` }
              : undefined
          }
        />
      ))}
    </span>
  );
}

export function WarmSkin({ motion }: SkinProps) {
  const k = KOLAM_WARM_SEED7;
  const still = motion === "still";
  const r = k.cell * 0.2;

  return (
    <svg
      aria-hidden
      focusable="false"
      className={cn(styles.art, styles.artWarm)}
      viewBox="-4 -4 108 108"
    >
      <path d={k.d} className={styles.kolamTrack} />
      <path
        d={k.d}
        pathLength={100}
        className={cn(
          styles.kolamLight,
          still ? styles.kolamLightStill : styles.kolamLightRun,
        )}
        style={still ? undefined : { animationPlayState: "running" }}
      />
      {k.dots.map(([x, y], i) => {
        const peak = (((k.phases[i] - 0.08) % 1) + 1) % 1;
        const delayMs = peak * KOLAM_LAP_MS - KOLAM_LAP_MS;
        return (
          <circle
            key={i}
            cx={x.toFixed(2)}
            cy={y.toFixed(2)}
            r={r.toFixed(2)}
            className={cn(
              styles.kolamDot,
              still ? styles.kolamDotStill : styles.kolamDotRun,
            )}
            style={
              still
                ? undefined
                : {
                    animationDelay: `${delayMs}ms`,
                  }
            }
          />
        );
      })}
    </svg>
  );
}

/** Warm kolam is the default decorative art for loader-in-card. */
export function PlayfulSkin(props: SkinProps) {
  return <WarmSkin {...props} />;
}