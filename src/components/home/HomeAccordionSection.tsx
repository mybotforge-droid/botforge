"use client";

import type { LucideIcon } from "lucide-react";
import { ChevronRight } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

const SHELL =
  "overflow-hidden rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] shadow-[0_8px_30px_rgba(15,23,42,0.05)]";

const TRIGGER =
  "flex w-full cursor-pointer items-center gap-3 px-4 py-3.5 text-left outline-none transition-colors hover:bg-[var(--color-muted)]/40 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-400";

type Props = {
  icon: LucideIcon;
  title: string;
  subtitle: string;
  open: boolean;
  onToggle: () => void;
  children?: ReactNode;
};

export function HomeAccordionSection({
  icon: Icon,
  title,
  subtitle,
  open,
  onToggle,
  children,
}: Props) {
  return (
    <section className={SHELL}>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => {
          onToggle();
        }}
        className={cn(TRIGGER, open && "border-b border-[var(--color-border)]")}
      >
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-sm">
          <Icon className="h-5 w-5" strokeWidth={2.25} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold text-[var(--color-foreground)]">{title}</p>
          <p className="text-xs text-[var(--color-muted-foreground)]">{subtitle}</p>
        </div>
        <ChevronRight
          className={cn(
            "h-5 w-5 shrink-0 text-slate-400 transition-transform duration-200",
            open && "rotate-90",
          )}
          aria-hidden
        />
      </button>
      {open ? children : null}
    </section>
  );
}