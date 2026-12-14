"use client";

import { useEffect, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  CheckCircle2,
  Info,
  X,
  XCircle,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

export type AlertTone = "error" | "warning" | "success" | "info";

const TONES: Record<
  AlertTone,
  {
    icon: LucideIcon;
    iconWrap: string;
    iconColor: string;
    primaryButton: string;
  }
> = {
  error: {
    icon: XCircle,
    iconWrap: "bg-rose-50",
    iconColor: "text-rose-500",
    primaryButton: "bg-rose-500 text-white hover:bg-rose-600",
  },
  warning: {
    icon: AlertTriangle,
    iconWrap: "bg-amber-50",
    iconColor: "text-amber-600",
    primaryButton: "bg-amber-500 text-white hover:bg-amber-600",
  },
  success: {
    icon: CheckCircle2,
    iconWrap: "bg-emerald-50",
    iconColor: "text-emerald-600",
    primaryButton: "bg-emerald-600 text-white hover:bg-emerald-700",
  },
  info: {
    icon: Info,
    iconWrap: "bg-indigo-50",
    iconColor: "text-indigo-600",
    primaryButton: "bg-violet-600 text-white hover:bg-violet-700",
  },
};

export type AlertAction = {
  label: string;
  onClick: () => void;
};

type Props = {
  open: boolean;
  onClose: () => void;
  title: string;
  message?: ReactNode;
  tone?: AlertTone;
  /** Primary button; defaults to an "OK" that closes the dialog. */
  action?: AlertAction;
  /** Optional secondary button (e.g. "Cancel"), rendered as an outline. */
  secondary?: AlertAction;
};

/** Centered card modal for errors, warnings, confirmations and notices. */
export function AlertDialog({
  open,
  onClose,
  title,
  message,
  tone = "error",
  action,
  secondary,
}: Props) {
  const t = TONES[tone];
  const Icon = t.icon;
  const primary = action ?? { label: "OK", onClick: onClose };

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="absolute inset-0 z-[90] flex items-center justify-center p-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <button
            type="button"
            className="absolute inset-0 bg-slate-900/35 backdrop-blur-[2px]"
            aria-label="Close"
            onClick={onClose}
          />
          <motion.div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="alert-dialog-title"
            initial={{ scale: 0.94, y: 10 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.96, y: 6 }}
            transition={{ type: "spring", damping: 24, stiffness: 340 }}
            className="relative w-full max-w-[340px] rounded-3xl border border-[var(--color-border)] bg-[var(--color-card)] px-6 pb-6 pt-8 text-center shadow-[0_24px_48px_rgba(15,23,42,0.12)]"
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Close dialog"
              className="absolute right-4 top-4 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
            >
              <X className="h-4 w-4" strokeWidth={2.25} />
            </button>

            <div
              className={cn(
                "mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full",
                t.iconWrap,
              )}
            >
              <Icon className={cn("h-7 w-7", t.iconColor)} strokeWidth={2.25} />
            </div>

            <h2
              id="alert-dialog-title"
              className="text-lg font-bold text-[var(--color-foreground)]"
            >
              {title}
            </h2>
            {message ? (
              <div className="mt-2 text-sm leading-relaxed text-[var(--color-muted-foreground)]">
                {message}
              </div>
            ) : null}

            <div
              className={cn(
                "mt-6 flex gap-3",
                secondary ? "flex-row" : "flex-col",
              )}
            >
              {secondary ? (
                <button
                  type="button"
                  onClick={secondary.onClick}
                  className="flex-1 cursor-pointer rounded-full border border-[var(--color-border)] bg-[var(--color-card)] py-3 text-sm font-semibold text-[var(--color-foreground)] transition hover:bg-[var(--color-muted)]"
                >
                  {secondary.label}
                </button>
              ) : null}
              <button
                type="button"
                onClick={primary.onClick}
                autoFocus
                className={cn(
                  "cursor-pointer rounded-full py-3 text-sm font-semibold shadow-sm transition",
                  secondary ? "flex-1" : "w-full",
                  t.primaryButton,
                )}
              >
                {primary.label}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}