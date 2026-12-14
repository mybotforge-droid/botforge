"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, MessageCircleQuestion } from "lucide-react";
import { SubPageHeader } from "@/components/member/SubPageHeader";
import { SupportTicketsPanel } from "@/components/member/SupportTicketsPanel";
import { cn } from "@/lib/utils";

const FAQS: { q: string; a: string }[] = [
  {
    q: "How do I forge a bot?",
    a: "Go to Bots → Forge Bot. Pick Bot Agent skills, choose an avatar and name, confirm payment from your wallet balance, and wait for training to finish.",
  },
  {
    q: "How do Bot Agents earn?",
    a: "Your bot earns by doing online tasks. While it’s active, those earnings are added to your wallet balance (see Bots for details).",
  },
  {
    q: "Where are my bots?",
    a: "Open the Bots tab for all your agents. Tap a bot to see status, daily earnings, and how long it stays active.",
  },
  {
    q: "How do I top up my wallet?",
    a: "From Home or Wallet, tap Top up, choose an amount, and complete payment. Funds appear in your wallet balance once confirmed.",
  },
  {
    q: "How long do withdrawals take?",
    a: "Withdrawals are reviewed before payout to GCash, Maya, or GoTyme Bank. You can follow status under Wallet → History.",
  },
  {
    q: "How do referrals work?",
    a: "Share your invite link from My team. When someone in your network forges a bot, you earn commission on their purchase: L1 (direct) 20%, L2 2%, L3 1%. Wallet top-ups alone do not pay commission.",
  },
  {
    q: "I forgot my password.",
    a: "On sign-in, tap Forgot password for a reset email. If you are already signed in, use Profile → Security to set a new password.",
  },
];

type HelpTab = "faq" | "tickets";

export function HelpView() {
  const [tab, setTab] = useState<HelpTab>("faq");
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <div className="flex min-h-0 flex-1 flex-col bg-[var(--color-background)]">
      <SubPageHeader title="Help & Support" />
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 pb-8">
        <div
          className="grid grid-cols-2 gap-1 rounded-xl bg-[var(--color-muted)]/60 p-1"
          role="tablist"
        >
          {(
            [
              { id: "faq" as const, label: "FAQ" },
              { id: "tickets" as const, label: "My tickets" },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id)}
              className={cn(
                "rounded-lg py-2 text-sm font-semibold transition",
                tab === t.id
                  ? "bg-[var(--color-card)] text-[var(--color-foreground)] shadow-sm"
                  : "text-[var(--color-muted-foreground)]",
              )}
            >
              {t.label}
            </button>
          ))}
        </div>

        {tab === "faq" ? (
          <section>
            <div className="mb-3 flex items-center gap-2 px-0.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
                <MessageCircleQuestion className="h-4 w-4" />
              </span>
              <p className="text-sm font-bold text-[var(--color-foreground)]">
                Frequently asked questions
              </p>
            </div>

            <ul className="space-y-2">
              {FAQS.map((f, i) => {
                const isOpen = openFaq === i;
                return (
                  <motion.li
                    key={f.q}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.03 }}
                  >
                    <div
                      className={cn(
                        "overflow-hidden rounded-2xl border bg-[var(--color-card)] shadow-sm",
                        isOpen ? "border-violet-200" : "border-[var(--color-border)]",
                      )}
                    >
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() => setOpenFaq(isOpen ? null : i)}
                        className="flex w-full items-center gap-3 px-4 py-3 text-left"
                      >
                        <span className="flex-1 text-sm font-semibold text-[var(--color-foreground)]">
                          {f.q}
                        </span>
                        <motion.span animate={{ rotate: isOpen ? 180 : 0 }}>
                          <ChevronDown className="h-4 w-4 text-slate-400" />
                        </motion.span>
                      </button>
                      <AnimatePresence initial={false}>
                        {isOpen ? (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: "auto", opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            className="overflow-hidden"
                          >
                            <p className="px-4 pb-3 text-[13px] leading-relaxed text-[var(--color-muted-foreground)]">
                              {f.a}
                            </p>
                          </motion.div>
                        ) : null}
                      </AnimatePresence>
                    </div>
                  </motion.li>
                );
              })}
            </ul>
          </section>
        ) : (
          <SupportTicketsPanel />
        )}
      </div>
    </div>
  );
}