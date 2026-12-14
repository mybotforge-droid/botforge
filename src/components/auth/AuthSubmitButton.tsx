"use client";

import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Loader2 } from "lucide-react";

export function AuthSubmitButton({
  loading,
  disabled = false,
  children,
  variant = "default",
  tone = "dark",
}: {
  loading: boolean;
  disabled?: boolean;
  children: React.ReactNode;
  variant?: "default" | "pill";
  tone?: "dark" | "light";
}) {
  const reduced = useReducedMotion();
  const inactive = loading || disabled;

  const pillClass =
    tone === "light"
      ? "group relative mt-4 flex w-full max-w-[min(100%,260px)] cursor-pointer items-center justify-center overflow-hidden rounded-full border-0 bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 py-3 text-sm font-bold tracking-[0.2em] text-white shadow-[0_10px_28px_rgba(79,70,229,0.35)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-400 disabled:cursor-not-allowed disabled:opacity-70"
      : "group relative mt-4 flex w-full max-w-[200px] cursor-pointer items-center justify-center overflow-hidden rounded-full border-2 border-white/90 bg-gradient-to-r from-blue-500 via-indigo-500 to-violet-600 py-2.5 text-sm font-bold tracking-[0.2em] text-white shadow-[0_8px_28px_rgba(59,130,246,0.45)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300 disabled:cursor-not-allowed disabled:opacity-70";

  const defaultClass =
    "group relative mt-2 flex w-full cursor-pointer items-center justify-center gap-2 overflow-hidden rounded-2xl border border-emerald-400/40 bg-gradient-to-r from-emerald-400 to-emerald-600 py-3.5 text-sm font-bold tracking-wide text-[var(--color-on-accent)] shadow-[0_0_28px_rgba(34,197,94,0.35)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-ring)] disabled:cursor-not-allowed disabled:opacity-70";

  return (
    <motion.button
      type="submit"
      disabled={inactive}
      initial="rest"
      animate="rest"
      whileHover={inactive ? undefined : "hover"}
      whileTap={{ scale: 0.97 }}
      className={variant === "pill" ? pillClass : defaultClass}
    >
      {!inactive && !reduced && (
        <motion.span
          aria-hidden
          className="pointer-events-none absolute inset-y-0 w-1/3 -skew-x-12 bg-gradient-to-r from-transparent via-white/25 to-transparent"
          initial={{ left: "-40%" }}
          animate={{ left: "140%" }}
          transition={{ duration: 1.8, repeat: Infinity, repeatDelay: 1.2 }}
        />
      )}
      {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
      <span className="relative uppercase">{children}</span>
      {!inactive && variant === "default" && (
        <motion.span
          className="relative flex h-6 w-6 items-center justify-center rounded-full bg-black/15"
          variants={{ rest: { x: 0 }, hover: { x: 4 } }}
          transition={{ type: "spring", stiffness: 400, damping: 15 }}
        >
          <ArrowRight className="h-3.5 w-3.5" />
        </motion.span>
      )}
    </motion.button>
  );
}