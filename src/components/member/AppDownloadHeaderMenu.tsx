"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Download, Smartphone } from "lucide-react";
import { AlertDialog } from "@/components/member/AlertDialog";
import { APP_APK_PATH } from "@/lib/branding";

const headerIconShell =
  "flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-[var(--color-card)] text-[var(--color-foreground)] shadow-[0_0_0_1px_rgba(15,23,42,0.06),0_4px_12px_rgba(15,23,42,0.06)] ring-1 ring-slate-200/90 transition active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--color-ring)]";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

function isStandaloneDisplay(): boolean {
  if (typeof window === "undefined") return false;
  const nav = navigator as Navigator & { standalone?: boolean };
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    nav.standalone === true
  );
}

/** Download APK + add to home screen — header menu beside Telegram. */
export function AppDownloadHeaderMenu() {
  const menuRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [iosHintOpen, setIosHintOpen] = useState(false);
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [standalone, setStandalone] = useState(false);

  useEffect(() => {
    setStandalone(isStandaloneDisplay());

    const onPrompt = (event: Event) => {
      event.preventDefault();
      setDeferred(event as BeforeInstallPromptEvent);
    };

    window.addEventListener("beforeinstallprompt", onPrompt);
    return () => window.removeEventListener("beforeinstallprompt", onPrompt);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const addToHomeScreen = useCallback(async () => {
    setOpen(false);
    if (deferred) {
      await deferred.prompt();
      await deferred.userChoice;
      setDeferred(null);
      return;
    }
    setIosHintOpen(true);
  }, [deferred]);

  return (
    <>
      <div ref={menuRef} className="relative">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-haspopup="menu"
          aria-expanded={open}
          aria-label="Download app"
          className={headerIconShell}
        >
          <Download className="h-4 w-4" strokeWidth={2.25} />
        </button>

        <AnimatePresence>
          {open ? (
            <motion.div
              role="menu"
              aria-label="App download"
              initial={{ opacity: 0, y: -6, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6, scale: 0.96 }}
              transition={{ duration: 0.15 }}
              className="absolute right-0 top-full z-50 mt-2 min-w-[13.5rem] origin-top-right overflow-hidden rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] py-1 shadow-[0_16px_48px_rgba(15,23,42,0.14)]"
            >
              {!standalone ? (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => void addToHomeScreen()}
                  className="flex w-full cursor-pointer items-center gap-2.5 px-3.5 py-2.5 text-left text-sm font-semibold text-[var(--color-foreground)] transition hover:bg-[var(--color-muted)]/60"
                >
                  <Smartphone className="h-4 w-4 shrink-0 text-indigo-600" />
                  Add to Home Screen
                </button>
              ) : null}
              <a
                role="menuitem"
                href={APP_APK_PATH}
                download="BotForge.apk"
                onClick={() => setOpen(false)}
                className="flex w-full cursor-pointer items-center gap-2.5 px-3.5 py-2.5 text-left text-sm font-semibold text-[var(--color-foreground)] transition hover:bg-[var(--color-muted)]/60"
              >
                <Download className="h-4 w-4 shrink-0 text-indigo-600" />
                Download APK
              </a>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>

      <AlertDialog
        open={iosHintOpen}
        onClose={() => setIosHintOpen(false)}
        title="Add to Home Screen"
        message={
          deferred
            ? "Use the install prompt when your browser offers it."
            : "On iPhone: open this site in Safari, tap Share, then Add to Home Screen. On Android Chrome: you can also install from the browser menu when available."
        }
      />
    </>
  );
}