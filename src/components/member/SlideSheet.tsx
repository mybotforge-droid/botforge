"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useLayoutEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

/** Mount target for overlays — must match `PhoneFrame` shell id. */
export const PHONE_SHELL_ID = "botforge-phone-shell";

export type SlideSheetMaxHeight = "half" | "three-quarters";

const MAX_HEIGHT_CLASS: Record<SlideSheetMaxHeight, string> = {
  half: "max-h-[50%]",
  "three-quarters": "max-h-[75%]",
};

type Props = {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  /** Max height within the phone shell. Default: half screen. */
  maxHeight?: SlideSheetMaxHeight;
};

function useVisualViewportInset(active: boolean) {
  const [insetBottom, setInsetBottom] = useState(0);

  useEffect(() => {
    if (!active || typeof window === "undefined") {
      setInsetBottom(0);
      return;
    }
    const vv = window.visualViewport;
    if (!vv) return;

    const sync = () => {
      const gap = window.innerHeight - vv.height - vv.offsetTop;
      setInsetBottom(Math.max(0, Math.round(gap)));
    };

    sync();
    vv.addEventListener("resize", sync);
    vv.addEventListener("scroll", sync);
    return () => {
      vv.removeEventListener("resize", sync);
      vv.removeEventListener("scroll", sync);
    };
  }, [active]);

  return insetBottom;
}

export function SlideSheet({ open, onClose, children, maxHeight = "half" }: Props) {
  const [shell, setShell] = useState<HTMLElement | null>(null);
  const keyboardInset = useVisualViewportInset(open);

  useLayoutEffect(() => {
    setShell(document.getElementById(PHONE_SHELL_ID));
  }, []);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  const sheet = (
    <AnimatePresence>
      {open && (
        <motion.div
          className="absolute inset-0 z-[60] flex flex-col justify-end"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <motion.button
            type="button"
            className="absolute inset-0 bg-slate-900/40 backdrop-blur-[2px]"
            aria-label="Close"
            onClick={onClose}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", damping: 28, stiffness: 320 }}
            className={`relative w-full overflow-y-auto overscroll-contain [-webkit-overflow-scrolling:touch] ${MAX_HEIGHT_CLASS[maxHeight]}`}
            style={{
              paddingBottom: keyboardInset > 0 ? keyboardInset : undefined,
            }}
          >
            <div className="sheet-safe-bottom rounded-t-[1.35rem] bg-white shadow-[0_-16px_48px_rgba(15,23,42,0.12)] ring-1 ring-slate-200/90">
              <div className="flex justify-center pt-2.5 pb-0.5" aria-hidden>
                <div className="h-1 w-11 rounded-full bg-slate-200" />
              </div>
              {children}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );

  if (!shell) return null;
  return createPortal(sheet, shell);
}