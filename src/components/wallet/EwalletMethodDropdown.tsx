"use client";

import Image from "next/image";
import { useEffect, useId, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, ChevronDown } from "lucide-react";
import { sheetLabel } from "@/components/member/sheet-ui";
import type { WithdrawMethod } from "@/lib/starpago";
import { cn } from "@/lib/utils";

type WithdrawMethodMeta = {
  src: string;
  alt: string;
  label: string;
  /** Wide logotypes (e.g. GoTyme) need more horizontal room in the row. */
  logoBoxClass?: string;
};

export const WITHDRAW_METHODS: Record<WithdrawMethod, WithdrawMethodMeta> = {
  gcash: { src: "/payments/gcash.png", alt: "GCash", label: "GCash" },
  maya: { src: "/payments/maya.png", alt: "Maya", label: "Maya" },
  gotyme: {
    src: "/payments/gotyme.png",
    alt: "GoTyme Bank",
    label: "GoTyme Bank",
    logoBoxClass: "h-9 w-[7.25rem]",
  },
};

/** @deprecated Use WithdrawMethod */
export type EwalletMethod = WithdrawMethod;

export const EWALLET_METHODS = WITHDRAW_METHODS;

const WITHDRAW_METHOD_ORDER: WithdrawMethod[] = ["gcash", "maya", "gotyme"];

type Props = {
  value: WithdrawMethod;
  onChange: (method: WithdrawMethod) => void;
  label?: string;
  className?: string;
};

export function EwalletMethodDropdown({
  value,
  onChange,
  label = "Payout method",
  className,
}: Props) {
  const listId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const selected = WITHDRAW_METHODS[value];

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  function pick(method: WithdrawMethod) {
    onChange(method);
    setOpen(false);
  }

  return (
    <div ref={rootRef} className={cn("relative", className)}>
      <p className={cn(sheetLabel, "mb-2")}>{label}</p>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={listId}
        aria-haspopup="listbox"
        onClick={() => setOpen((v) => !v)}
        className={cn(
          "flex w-full cursor-pointer items-center gap-3 rounded-2xl border-2 bg-white px-3 py-2.5 text-left transition",
          open
            ? "border-indigo-400 ring-2 ring-indigo-500/20"
            : "border-slate-100 hover:border-slate-200",
        )}
      >
        <span
          className={cn(
            "relative h-9 w-[5.5rem] shrink-0",
            selected.logoBoxClass,
          )}
        >
          <Image
            src={selected.src}
            alt={selected.alt}
            fill
            className="object-contain object-left"
            sizes="116px"
          />
        </span>
        <span className="min-w-0 flex-1 text-sm font-semibold text-[var(--color-foreground)]">
          {selected.label}
        </span>
        <ChevronDown
          className={cn(
            "h-5 w-5 shrink-0 text-slate-400 transition",
            open && "rotate-180 text-indigo-500",
          )}
        />
      </button>

      <AnimatePresence>
        {open ? (
          <motion.ul
            id={listId}
            role="listbox"
            aria-label={label}
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.15 }}
            className="absolute z-40 mt-2 w-full overflow-hidden rounded-2xl border border-slate-200 bg-white py-1 shadow-[0_16px_40px_rgba(15,23,42,0.12)]"
          >
            {WITHDRAW_METHOD_ORDER.map((method) => {
              const meta = WITHDRAW_METHODS[method];
              const isSelected = method === value;
              return (
                <li key={method} role="option" aria-selected={isSelected}>
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => pick(method)}
                    className={cn(
                      "flex w-full cursor-pointer items-center gap-3 px-3 py-2.5 text-left transition hover:bg-indigo-50/80",
                      isSelected && "bg-indigo-50",
                    )}
                  >
                    <span
                      className={cn(
                        "relative h-9 w-[5.5rem] shrink-0",
                        meta.logoBoxClass,
                      )}
                    >
                      <Image
                        src={meta.src}
                        alt={meta.alt}
                        fill
                        className="object-contain object-left"
                        sizes="116px"
                      />
                    </span>
                    <span className="flex-1 text-sm font-semibold text-slate-900">
                      {meta.label}
                    </span>
                    {isSelected ? (
                      <Check className="h-4 w-4 shrink-0 text-indigo-600" strokeWidth={2.5} />
                    ) : null}
                  </button>
                </li>
              );
            })}
          </motion.ul>
        ) : null}
      </AnimatePresence>
    </div>
  );
}