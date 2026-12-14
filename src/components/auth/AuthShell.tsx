"use client";

import { motion, useReducedMotion } from "framer-motion";
import { BotforgeLogo } from "@/components/member/BotforgeLogo";
import { BRAND } from "@/lib/branding";

type Props = {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  hero?: boolean;
};

export function AuthShell({ title, subtitle, children, footer, hero = false }: Props) {
  const still = useReducedMotion() ?? false;

  return (
    <div className="relative flex min-h-0 flex-1 flex-col overflow-y-auto px-6 py-8">
      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="relative flex flex-col items-center gap-2"
      >
        {hero ? (
          <img
            src={BRAND.logo}
            alt={BRAND.alt}
            className="h-16 w-auto object-contain brightness-110"
            draggable={false}
          />
        ) : (
          <BotforgeLogo />
        )}
        <p className="text-center text-[11px] font-medium tracking-wide text-[var(--color-muted-foreground)]">
          {BRAND.tagline}
        </p>
      </motion.div>

      <div className="relative mt-6 text-center">
        <h1 className="text-2xl font-extrabold tracking-tight text-[var(--color-foreground)]">
          {title}
        </h1>
        {subtitle ? (
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.15 }}
            className="mt-1 text-xs font-medium text-[var(--color-muted-foreground)]"
          >
            {subtitle}
          </motion.p>
        ) : null}
      </div>

      <motion.div
        initial={still ? undefined : { opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: "spring", damping: 22, stiffness: 200, delay: 0.1 }}
        className="mint-glass mint-card relative mt-5 p-5"
      >
        {children}
      </motion.div>

      {footer ? <div className="relative mt-5 pb-2 text-[var(--color-muted-foreground)]">{footer}</div> : null}
    </div>
  );
}