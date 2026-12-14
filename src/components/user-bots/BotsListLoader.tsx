"use client";

import { StatusLoader } from "@/components/ui/status-loader";
import { cn } from "@/lib/utils";

type Props = {
  className?: string;
  /** Status line beside the kolam animation. */
  label?: string;
};

export function BotsListLoader({
  className,
  label = "Loading your bots",
}: Props) {
  return (
    <div
      className={cn(
        "grid min-h-52 w-full place-items-center rounded-2xl border border-[var(--mybots-border)] bg-white p-8 shadow-sm",
        className,
      )}
    >
      <StatusLoader label={label} />
    </div>
  );
}