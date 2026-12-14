"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Bell, ChevronRight, Headphones, X } from "lucide-react";
import { formatDateManila } from "@/lib/format";
import type { MemberNotification } from "@/lib/member-notifications";
import { cn } from "@/lib/utils";

type Props = {
  notifications: MemberNotification[];
  loading: boolean;
  onClose: () => void;
  onMarkRead: (id: string) => void;
};

function NotificationDetailModal({
  notification,
  onClose,
}: {
  notification: MemberNotification;
  onClose: () => void;
}) {
  const isSupport = notification.id.startsWith("support-reply-");

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <motion.div
      className="fixed inset-0 z-[200] flex items-center justify-center p-6"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <button
        type="button"
        className="absolute inset-0 bg-slate-900/40 backdrop-blur-[2px]"
        aria-label="Close"
        onClick={onClose}
      />
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-labelledby="notification-detail-title"
        initial={{ scale: 0.94, y: 10 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.96, y: 6 }}
        transition={{ type: "spring", damping: 24, stiffness: 340 }}
        className="relative w-full max-w-[340px] rounded-3xl border border-[var(--color-border)] bg-[var(--color-card)] px-6 pb-6 pt-8 text-left shadow-[0_24px_48px_rgba(15,23,42,0.14)]"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute right-4 top-4 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
        >
          <X className="h-4 w-4" strokeWidth={2.25} />
        </button>

        <div
          className={cn(
            "mb-4 flex h-12 w-12 items-center justify-center rounded-full",
            isSupport
              ? "bg-violet-100 text-violet-700"
              : "bg-indigo-50 text-indigo-600",
          )}
        >
          {isSupport ? (
            <Headphones className="h-6 w-6" strokeWidth={2} />
          ) : (
            <Bell className="h-6 w-6" strokeWidth={2} />
          )}
        </div>

        <h2
          id="notification-detail-title"
          className="pr-8 text-lg font-bold text-[var(--color-foreground)]"
        >
          {notification.title}
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-[var(--color-muted-foreground)]">
          {notification.body}
        </p>
        <p className="mt-4 text-xs font-medium text-slate-400">
          {formatDateManila(notification.createdAt)}
        </p>

        <button
          type="button"
          onClick={onClose}
          className="mt-6 w-full cursor-pointer rounded-2xl bg-violet-600 py-3 text-sm font-bold text-white transition hover:bg-violet-700"
        >
          OK
        </button>
      </motion.div>
    </motion.div>
  );
}

/** Notification list for the header dropdown (not a bottom sheet). */
export function MemberNotificationsPanel({
  notifications,
  loading,
  onClose,
  onMarkRead,
}: Props) {
  const [detail, setDetail] = useState<MemberNotification | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  function openDetail(n: MemberNotification) {
    onMarkRead(n.id);
    onClose();
    setDetail(n);
  }

  return (
    <>
      <div className="flex max-h-[min(70vh,22rem)] w-[min(calc(100vw-2rem),20rem)] flex-col">
        <div className="shrink-0 border-b border-[var(--color-border)] px-4 py-3">
          <h2 className="text-lg font-bold text-[var(--color-foreground)]">
            Notifications
          </h2>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-2">
          {loading ? (
            <p className="py-8 text-center text-sm text-[var(--color-muted-foreground)]">
              Loading…
            </p>
          ) : notifications.length === 0 ? (
            <p className="py-10 text-center text-sm text-[var(--color-muted-foreground)]">
              No notifications yet.
            </p>
          ) : (
            <ul>
              {notifications.map((n) => {
                const isSupport = n.id.startsWith("support-reply-");
                return (
                  <li key={n.id}>
                    <button
                      type="button"
                      onClick={() => openDetail(n)}
                      className={cn(
                        "flex w-full gap-3 rounded-xl px-2 py-2.5 text-left transition",
                        "hover:bg-[var(--color-muted)]/60",
                      )}
                    >
                      <span
                        className={cn(
                          "flex h-12 w-12 shrink-0 items-center justify-center rounded-full",
                          isSupport
                            ? "bg-violet-100 text-violet-700"
                            : "bg-[var(--color-muted)] text-violet-600",
                        )}
                      >
                        {isSupport ? (
                          <Headphones className="h-5 w-5" strokeWidth={2} />
                        ) : (
                          <Bell className="h-5 w-5" strokeWidth={2} />
                        )}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold leading-snug text-[var(--color-foreground)]">
                          {n.title}
                        </p>
                        <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-[var(--color-muted-foreground)]">
                          {n.body}
                        </p>
                        <p className="mt-1 text-[10px] text-slate-400">
                          {formatDateManila(n.createdAt)}
                        </p>
                      </div>
                      <ChevronRight className="h-4 w-4 shrink-0 self-center text-slate-300" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>

      {mounted && detail
        ? createPortal(
            <AnimatePresence>
              {detail ? (
                <NotificationDetailModal
                  key={detail.id}
                  notification={detail}
                  onClose={() => setDetail(null)}
                />
              ) : null}
            </AnimatePresence>,
            document.body,
          )
        : null}
    </>
  );
}

/** @deprecated Use MemberNotificationsPanel in the header dropdown. */
export const MemberNotificationsSheet = MemberNotificationsPanel;