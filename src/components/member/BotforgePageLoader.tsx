"use client";

import { StatusLoader } from "@/components/ui/status-loader";
import { cn } from "@/lib/utils";

type Props = {
  /** Status line; defaults to “Loading”. */
  label?: string;
  subtitle?: string;
  className?: string;
};

/**
 * Full-page loading block: [21st loader-in-card](https://21st.dev/@sarat-asymmetrica/components/loader/loader-in-card).
 */
export function BotforgePageLoader({
  label = "Loading",
  subtitle,
  className,
}: Props) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-3 px-6 py-12",
        className,
      )}
    >
      <div
        className={cn(
          "grid min-h-24 w-full max-w-sm place-items-center rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] p-5 shadow-sm",
        )}
      >
        <StatusLoader label={label} />
      </div>
      {subtitle ? (
        <p className="max-w-xs text-center text-xs text-[var(--color-muted-foreground)]">
          {subtitle}
        </p>
      ) : null}
    </div>
  );
}