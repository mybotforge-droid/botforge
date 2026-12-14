"use client";

import type { LucideIcon } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import type { ReactNode } from "react";
import { SIGNUP_BONUS_PHP } from "@/lib/plans";

const ROBOT_HERO = "/assets/Glowing Neon Robot Avatar.png";

type Props = {
  children?: ReactNode;
  footer?: ReactNode;
  loading?: boolean;
};

export function SignupForgeShell({ children, footer, loading }: Props) {
  const still = useReducedMotion() ?? false;

  return (
    <div className="relative flex min-h-0 flex-1 flex-col overflow-y-auto px-3.5 py-6">
      <motion.div
        initial={still ? undefined : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45 }}
        className="relative mx-auto w-full max-w-[min(100%,420px)]"
      >
        <div className="flex flex-col items-center text-center">
          <motion.div
            initial={still ? undefined : { scale: 0.92, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: "spring", damping: 20, stiffness: 240, delay: 0.05 }}
            className="relative"
          >
            <div
              className="pointer-events-none absolute inset-0 rounded-full bg-violet-400/25 blur-2xl"
              aria-hidden
            />
            {/* eslint-disable-next-line @next/next/no-img-element -- static marketing asset */}
            <img
              src={ROBOT_HERO}
              alt=""
              width={88}
              height={88}
              draggable={false}
              className="relative h-[5.5rem] w-[5.5rem] object-contain drop-shadow-[0_8px_24px_rgba(99,102,241,0.35)]"
            />
          </motion.div>
          <h1 className="mt-4 text-xl font-extrabold tracking-tight text-slate-900">
            Create your forge pass
          </h1>
          <p className="mt-1 max-w-[18rem] text-[13px] leading-snug text-slate-500">
            Invite-only access · deploy bots and earn from your network
          </p>
          <ul className="mt-4 flex flex-wrap items-center justify-center gap-2">
            <BenefitChip>₱{SIGNUP_BONUS_PHP} bonus</BenefitChip>
            <BenefitChip>15-day trial</BenefitChip>
            <BenefitChip>Invite only</BenefitChip>
          </ul>
        </div>

        <div className="relative mt-6">
          <div
            className="pointer-events-none absolute -inset-px rounded-[1.75rem]"
            style={{
              background:
                "linear-gradient(155deg, rgba(99,102,241,0.4), rgba(148,163,184,0.25) 50%, rgba(236,72,153,0.22))",
              boxShadow: "0 16px 48px rgba(15, 23, 42, 0.07)",
            }}
            aria-hidden
          />
          <div className="relative overflow-hidden rounded-[1.7rem] border border-slate-200/90 bg-white px-6 pb-8 pt-6 shadow-[0_12px_40px_rgba(15,23,42,0.05)]">
            {loading ? (
              <p className="py-8 text-center text-sm text-slate-400">Loading…</p>
            ) : (
              children
            )}
          </div>
        </div>

        {footer ? (
          <div className="mt-6 text-center text-sm text-slate-500">{footer}</div>
        ) : null}
      </motion.div>
    </div>
  );
}

function BenefitChip({ children }: { children: ReactNode }) {
  return (
    <li className="list-none rounded-full border border-indigo-200/80 bg-indigo-50/90 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-indigo-700">
      {children}
    </li>
  );
}

export function SignupFormSection({
  icon: Icon,
  title,
  children,
}: {
  icon: LucideIcon;
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="not-first:mt-7 not-first:border-t not-first:border-slate-100 not-first:pt-7">
      <div className="mb-4 flex items-center gap-2">
        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
          <Icon className="h-3.5 w-3.5" strokeWidth={2.25} />
        </span>
        <h2 className="text-[11px] font-bold uppercase tracking-[0.14em] text-slate-500">
          {title}
        </h2>
      </div>
      <div className="flex flex-col gap-5">{children}</div>
    </section>
  );
}