import type { ReactNode } from "react";

/** Outer glowing glass frame that groups a hero + stack of StatTiles + action. */
export function GlassPanel({
  children,
  glow = "rgba(99, 102, 241, 0.2)",
  className = "",
}: {
  children: ReactNode;
  glow?: string;
  className?: string;
}) {
  return (
    <div
      className={`mint-glass relative overflow-hidden rounded-3xl border border-indigo-500/15 bg-gradient-to-b from-[var(--color-card)] via-[var(--color-secondary)] to-[var(--color-muted)] p-3 ${className}`}
      style={{
        boxShadow: `0 0 28px ${glow}, inset 0 1px 0 rgba(255,255,255,0.9), inset 0 0 32px rgba(99,102,241,0.05)`,
      }}
    >
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-56"
        style={{
          background: `radial-gradient(ellipse 70% 60% at 50% 25%, ${glow}, transparent 70%)`,
        }}
      />
      <div className="relative">{children}</div>
    </div>
  );
}