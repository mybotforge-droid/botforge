"use client";

import type { ReactNode } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { BRAND } from "@/lib/branding";

type Theme = "dark" | "light";

type Props = {
  children: ReactNode;
  footer?: ReactNode;
  theme?: Theme;
};

export function AuthGlassCard({ children, footer, theme = "dark" }: Props) {
  const still = useReducedMotion() ?? false;
  const light = theme === "light";

  return (
    <div
      className={`relative flex min-h-0 flex-1 flex-col items-center justify-center overflow-y-auto py-10 ${
        light ? "px-3.5" : "px-5"
      }`}
    >
      {!light ? (
        <div
          className="pointer-events-none absolute inset-0"
          aria-hidden
          style={{
            background:
              "radial-gradient(ellipse 90% 70% at 50% 35%, rgba(37, 99, 235, 0.35), rgba(15, 23, 42, 0.15) 45%, transparent 70%)",
          }}
        />
      ) : null}

      <motion.div
        initial={still ? undefined : { opacity: 0, y: 20, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: "spring", damping: 26, stiffness: 220 }}
        className={`relative w-full ${light ? "max-w-[min(100%,400px)]" : "max-w-[340px]"}`}
      >
        {light ? (
          <div
            className="pointer-events-none absolute -inset-px rounded-[1.75rem]"
            style={{
              background:
                "linear-gradient(160deg, rgba(99,102,241,0.35), rgba(148,163,184,0.2) 45%, rgba(236,72,153,0.2))",
              boxShadow: "0 18px 50px rgba(15, 23, 42, 0.08)",
            }}
          />
        ) : (
          <>
            <div
              className="pointer-events-none absolute -inset-px rounded-[1.75rem]"
              style={{
                background:
                  "linear-gradient(160deg, rgba(34,211,238,0.55), rgba(56,189,248,0.15) 40%, rgba(129,140,248,0.35))",
                boxShadow:
                  "0 0 40px rgba(34,211,238,0.25), inset 0 0 60px rgba(34,211,238,0.08)",
              }}
            />
            <div className="pointer-events-none absolute -left-8 top-1/3 h-24 w-16 rounded-full bg-cyan-400/25 blur-2xl" />
            <div className="pointer-events-none absolute -right-8 top-1/2 h-28 w-16 rounded-full bg-cyan-400/20 blur-2xl" />
          </>
        )}

        <div
          className={
            light
              ? "relative overflow-hidden rounded-[1.85rem] border border-slate-200/90 bg-white px-9 pb-11 pt-12 shadow-[0_12px_40px_rgba(15,23,42,0.06)]"
              : "relative overflow-hidden rounded-[1.7rem] border border-cyan-400/45 px-7 pb-8 pt-10 backdrop-blur-xl"
          }
          style={
            light
              ? undefined
              : {
                  background:
                    "linear-gradient(180deg, rgba(30, 58, 138, 0.55) 0%, rgba(15, 23, 42, 0.75) 55%, rgba(8, 12, 28, 0.88) 100%)",
                  boxShadow: "inset 0 1px 0 rgba(255,255,255,0.12)",
                }
          }
        >
          {!light ? (
            <div className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-cyan-400/10 to-transparent" />
          ) : null}

          <motion.div
            initial={still ? undefined : { scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.08, type: "spring", stiffness: 300, damping: 22 }}
            className={`relative mx-auto flex justify-center ${light ? "mb-10" : "mb-8"}`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- static brand logo */}
            <img
              src={BRAND.logo}
              alt={BRAND.alt}
              width={300}
              height={120}
              draggable={false}
              className={
                light
                  ? "h-[6.5rem] w-auto max-w-[min(100%,300px)] object-contain"
                  : "h-[6.5rem] w-auto max-w-[min(100%,300px)] object-contain drop-shadow-[0_0_24px_rgba(34,211,238,0.4)]"
              }
            />
          </motion.div>

          {children}

          {footer ? <div className="relative mt-8 text-center text-sm">{footer}</div> : null}
        </div>
      </motion.div>
    </div>
  );
}