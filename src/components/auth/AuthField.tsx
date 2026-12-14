"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Eye, EyeOff, type LucideIcon } from "lucide-react";

type Props = {
  id: string;
  label: string;
  type?: string;
  placeholder?: string;
  value: string;
  onChange: (v: string) => void;
  required?: boolean;
  minLength?: number;
  autoComplete?: string;
  delay?: number;
  icon?: LucideIcon;
  readOnly?: boolean;
  disabled?: boolean;
  hint?: string;
  variant?: "boxed" | "underline";
  /** Underline fields on the login light card. */
  tone?: "dark" | "light";
};

export function AuthField({
  id,
  label,
  type = "text",
  placeholder,
  value,
  onChange,
  required,
  minLength,
  autoComplete,
  delay = 0,
  icon: Icon,
  readOnly,
  disabled,
  hint,
  variant = "boxed",
  tone = "dark",
}: Props) {
  const light = tone === "light";
  const [focused, setFocused] = useState(false);
  const [reveal, setReveal] = useState(false);
  const isPassword = type === "password";
  const isLocked = Boolean(readOnly || disabled);

  function handleChange(next: string) {
    if (isLocked) return;
    onChange(next);
  }

  if (variant === "underline") {
    return (
      <motion.label
        htmlFor={id}
        className="block"
        initial={{ opacity: 0, x: -8 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ type: "spring", damping: 22, stiffness: 200, delay }}
      >
        <motion.div
          className="relative flex items-center gap-4 border-b pb-2.5 transition-colors"
          animate={{
            borderColor: light
              ? focused
                ? "rgba(99,102,241,0.85)"
                : "rgba(148,163,184,0.75)"
              : focused
                ? "rgba(34,211,238,0.85)"
                : "rgba(255,255,255,0.35)",
          }}
        >
          {Icon ? (
            <Icon
              className={`h-[18px] w-[18px] shrink-0 transition-colors ${
                light
                  ? focused
                    ? "text-indigo-500"
                    : "text-slate-400"
                  : focused
                    ? "text-cyan-300"
                    : "text-white/80"
              }`}
              strokeWidth={1.75}
            />
          ) : null}
          <input
            id={id}
            type={isPassword && reveal ? "text" : type}
            required={required}
            minLength={minLength}
            autoComplete={autoComplete}
            placeholder={placeholder ?? label}
            value={value}
            readOnly={readOnly}
            disabled={disabled}
            onChange={(e) => handleChange(e.target.value)}
            onFocus={() => !isLocked && setFocused(true)}
            onBlur={() => setFocused(false)}
            className={`auth-no-autofill min-w-0 flex-1 bg-transparent text-[15px] outline-none read-only:cursor-not-allowed disabled:cursor-not-allowed read-only:opacity-75 disabled:opacity-70 ${
              light
                ? "auth-no-autofill--underline-light text-slate-900 placeholder:text-slate-400"
                : "auth-no-autofill--underline text-white placeholder:text-white/55"
            }`}
          />
          {isPassword ? (
            <button
              type="button"
              onClick={() => setReveal((v) => !v)}
              aria-label={reveal ? "Hide password" : "Show password"}
              className={
                light
                  ? "cursor-pointer text-slate-400 hover:text-indigo-600"
                  : "cursor-pointer text-white/50 hover:text-cyan-200"
              }
            >
              {reveal ? <EyeOff className="h-[18px] w-[18px]" /> : <Eye className="h-[18px] w-[18px]" />}
            </button>
          ) : null}
        </motion.div>
        {hint ? (
          <span
            className={`mt-1.5 block text-[11px] ${light ? "text-slate-500" : "text-white/45"}`}
          >
            {hint}
          </span>
        ) : null}
      </motion.label>
    );
  }

  return (
    <motion.label
      htmlFor={id}
      className="block"
      initial={{ opacity: 0, x: -12 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ type: "spring", damping: 20, stiffness: 200, delay }}
    >
      <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-widest text-[var(--color-muted-foreground)]">
        {label}
      </span>
      <motion.div
        className={`relative flex items-center rounded-2xl border bg-[var(--color-muted)] transition-colors ${
          isLocked ? "opacity-85" : ""
        }`}
        animate={{
          borderColor: isLocked
            ? "rgba(71,85,105,0.95)"
            : focused
              ? "rgba(34,211,238,0.75)"
              : "rgba(51,65,85,0.9)",
          boxShadow:
            isLocked || !focused
              ? "0 0 0 0 rgba(34,211,238,0), inset 0 1px 0 rgba(255,255,255,0.04)"
              : "0 0 0 3px rgba(34,211,238,0.12), 0 0 22px rgba(34,197,94,0.2)",
        }}
        transition={{ duration: 0.2 }}
      >
        {Icon && (
          <motion.span
            className="pl-3.5"
            animate={{ color: focused ? "#22d3ee" : "#94a3b8", scale: focused ? 1.1 : 1 }}
          >
            <Icon className="h-[18px] w-[18px]" />
          </motion.span>
        )}
        <input
          id={id}
          type={isPassword && reveal ? "text" : type}
          required={required}
          minLength={minLength}
          autoComplete={autoComplete}
          placeholder={placeholder}
          value={value}
          readOnly={readOnly}
          disabled={disabled}
          onChange={(e) => handleChange(e.target.value)}
          onFocus={() => !isLocked && setFocused(true)}
          onBlur={() => setFocused(false)}
          className="auth-no-autofill auth-no-autofill--boxed w-full bg-transparent px-3.5 py-3 text-[var(--color-foreground)] outline-none placeholder:text-[var(--color-muted-foreground)] read-only:cursor-not-allowed disabled:cursor-not-allowed read-only:opacity-75 disabled:opacity-70"
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setReveal((v) => !v)}
            aria-label={reveal ? "Hide password" : "Show password"}
            className="cursor-pointer pr-3.5 text-[var(--color-muted-foreground)] hover:text-cyan-300"
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={reveal ? "hide" : "show"}
                className="block"
                initial={{ opacity: 0, rotate: -90, scale: 0.6 }}
                animate={{ opacity: 1, rotate: 0, scale: 1 }}
                exit={{ opacity: 0, rotate: 90, scale: 0.6 }}
                transition={{ duration: 0.15 }}
              >
                {reveal ? <EyeOff className="h-[18px] w-[18px]" /> : <Eye className="h-[18px] w-[18px]" />}
              </motion.span>
            </AnimatePresence>
          </button>
        )}
      </motion.div>
      {hint ? (
        <span className="mt-1.5 block text-[11px] text-[var(--color-muted-foreground)]">{hint}</span>
      ) : null}
    </motion.label>
  );
}
