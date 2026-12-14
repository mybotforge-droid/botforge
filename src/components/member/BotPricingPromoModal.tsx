"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Expand, X } from "lucide-react";
import { ZoomableImageViewer } from "@/components/member/ZoomableImageViewer";
import { BOT_PRICING_EARNINGS_IMAGE } from "@/lib/post-login-promo";

type Props = {
  open: boolean;
  onClose: () => void;
};

export function BotPricingPromoModal({ open, onClose }: Props) {
  const [viewerOpen, setViewerOpen] = useState(false);

  useEffect(() => {
    if (!open) setViewerOpen(false);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (viewerOpen) setViewerOpen(false);
        else onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, viewerOpen, onClose]);

  return (
    <>
      <AnimatePresence>
        {open && !viewerOpen ? (
          <motion.div
            className="fixed inset-0 z-[150] flex items-end justify-center bg-slate-900/55 p-4 sm:items-center"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          >
            <motion.div
              role="dialog"
              aria-modal
              aria-labelledby="pricing-promo-title"
              className="relative w-full max-w-md overflow-hidden rounded-3xl border border-[var(--color-border)] bg-[var(--color-card)] shadow-[0_24px_60px_rgba(15,23,42,0.28)]"
              initial={{ y: 24, opacity: 0, scale: 0.98 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ y: 16, opacity: 0, scale: 0.98 }}
              transition={{ type: "spring", stiffness: 420, damping: 34 }}
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={onClose}
                className="absolute right-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-sm hover:bg-black/55"
                aria-label="Dismiss"
              >
                <X className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => setViewerOpen(true)}
                className="group relative block w-full text-left"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={BOT_PRICING_EARNINGS_IMAGE}
                  alt="Botforge bot pricing and projected 90-day earnings"
                  className="max-h-[min(70vh,32rem)] w-full object-cover object-top"
                />
                <span className="absolute inset-x-0 bottom-0 flex items-center justify-center gap-2 bg-gradient-to-t from-black/75 via-black/45 to-transparent px-4 pb-4 pt-16 text-sm font-medium text-white">
                  <Expand className="h-4 w-4 opacity-90" />
                  Tap to open full screen · zoom with pinch or scroll
                </span>
              </button>

              <div className="border-t border-[var(--color-border)] px-5 py-4">
                <h2
                  id="pricing-promo-title"
                  className="text-base font-semibold text-[var(--color-foreground)]"
                >
                  Bot pricing &amp; earnings
                </h2>
                <p className="mt-1 text-sm text-[var(--color-muted-foreground)]">
                  Projections are illustrative, not guaranteed returns.
                </p>
                <button
                  type="button"
                  onClick={onClose}
                  className="mt-4 w-full rounded-2xl bg-violet-600 py-3 text-sm font-semibold text-white hover:bg-violet-700"
                >
                  Continue to home
                </button>
              </div>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      <ZoomableImageViewer
        open={viewerOpen}
        onClose={() => setViewerOpen(false)}
        src={BOT_PRICING_EARNINGS_IMAGE}
        alt="Botforge bot pricing and projected 90-day earnings"
      />
    </>
  );
}