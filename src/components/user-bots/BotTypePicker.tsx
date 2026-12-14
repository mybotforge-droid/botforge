"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import { formatPhp } from "@/lib/format";
import { iconForBotType } from "@/lib/user-bots/catalog";
import type { CatalogBotType } from "@/lib/user-bots/queries";
import { cn } from "@/lib/utils";

type Props = {
  id: string;
  types: CatalogBotType[];
  value: string;
  onChange: (typeId: string) => void;
  disabled?: boolean;
};

export function BotTypePicker({ id, types, value, onChange, disabled }: Props) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  const selected = types.find((t) => t.id === value) ?? null;

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [open]);

  if (types.length === 0) {
    return (
      <p className="mt-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-sm text-amber-900">
        Bot Agent skills are unavailable. Apply the latest database migration, then
        refresh this page.
      </p>
    );
  }

  return (
    <div ref={rootRef} className="relative mt-2">
      <button
        id={id}
        type="button"
        disabled={disabled}
        aria-expanded={open}
        aria-haspopup="listbox"
        onClick={() => setOpen((o) => !o)}
        className={cn(
          "flex w-full items-center justify-between gap-2 rounded-xl border border-[var(--mybots-border)] bg-white px-3 py-2.5 text-left text-sm outline-none ring-violet-400 focus:ring-2",
          disabled && "opacity-60",
        )}
      >
        <span className="min-w-0 truncate">
          {selected ? (
            <span className="flex items-center gap-2">
              {(() => {
                const Icon = iconForBotType(selected.icon);
                return <Icon className="h-4 w-4 shrink-0 text-violet-600" />;
              })()}
              <span>
                {selected.name}{" "}
                <span className="text-[var(--mybots-muted)]">
                  — {formatPhp(selected.price)}
                </span>
              </span>
            </span>
          ) : (
            <span className="text-[var(--mybots-muted)]">Select Bot Agent skills</span>
          )}
        </span>
        <ChevronDown
          className={cn(
            "h-4 w-4 shrink-0 text-[var(--mybots-muted)] transition",
            open && "rotate-180",
          )}
        />
      </button>

      {open ? (
        <ul
          role="listbox"
          aria-labelledby={id}
          className="mt-2 max-h-56 overflow-y-auto overscroll-contain rounded-xl border border-[var(--mybots-border)] bg-white py-1 shadow-[0_12px_40px_rgba(23,35,61,0.12)]"
        >
          {types.map((t) => {
            const Icon = iconForBotType(t.icon);
            const isSelected = t.id === value;
            return (
              <li key={t.id} role="option" aria-selected={isSelected}>
                <button
                  type="button"
                  onClick={() => {
                    onChange(t.id);
                    setOpen(false);
                  }}
                  className={cn(
                    "flex w-full items-center gap-2 px-3 py-2.5 text-left text-sm transition hover:bg-[var(--mybots-accent-panel)]",
                    isSelected && "bg-violet-50",
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0 text-violet-600" />
                  <span className="min-w-0 flex-1 font-medium">{t.name}</span>
                  <span className="shrink-0 text-xs font-semibold text-[var(--mybots-muted)]">
                    {formatPhp(t.price)}
                  </span>
                  {isSelected ? (
                    <Check className="h-4 w-4 shrink-0 text-violet-600" />
                  ) : null}
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}