"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Bell } from "lucide-react";
import {
  MemberNotificationsPanel,
  NotificationDetailModal,
} from "@/components/member/MemberNotificationsSheet";
import { ProfileMenu } from "@/components/member/ProfileMenu";
import { AppDownloadHeaderMenu } from "@/components/member/AppDownloadHeaderMenu";
import { TelegramHeaderLink } from "@/components/member/TelegramHeaderLink";
import type { MemberNotification } from "@/lib/member-notifications";
import { notificationAllowed, usePreferences } from "@/lib/preferences";
import { readStorageWithLegacyChain } from "@/lib/storage-key-migrate";

const SEEN_STORAGE_KEY = "botforge_notification_seen";
const LEGACY_SEEN_STORAGE_KEYS = [
  "mintagent_notification_reads",
  "reelsmint_notification_reads",
  "tvpays_notification_reads",
] as const;

function loadSeenIds(): Set<string> {
  if (typeof window === "undefined") return new Set();
  try {
    const raw = readStorageWithLegacyChain(
      SEEN_STORAGE_KEY,
      ...LEGACY_SEEN_STORAGE_KEYS,
    );
    if (!raw) return new Set();
    return new Set(JSON.parse(raw) as string[]);
  } catch {
    return new Set();
  }
}

function persistSeenIds(ids: Set<string>) {
  try {
    window.localStorage.setItem(SEEN_STORAGE_KEY, JSON.stringify([...ids]));
  } catch {
    /* ignore */
  }
}

type Props = {
  trailing?: ReactNode;
  showProfile?: boolean;
  className?: string;
};

/** Notifications bell + profile avatar — shared across member headers. */
export function MemberHeaderActions({
  trailing,
  showProfile = true,
  className,
}: Props) {
  const notificationsRef = useRef<HTMLDivElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [selectedNotification, setSelectedNotification] =
    useState<MemberNotification | null>(null);
  const [detailMounted, setDetailMounted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [allNotifications, setNotifications] = useState<MemberNotification[]>([]);
  const [prefs] = usePreferences();
  const notifications = useMemo(
    () => allNotifications.filter((n) => notificationAllowed(n.id, prefs)),
    [allNotifications, prefs],
  );
  const [seenIds, setSeenIds] = useState<Set<string>>(() => new Set());

  useEffect(() => {
    setSeenIds(loadSeenIds());
  }, []);

  useEffect(() => {
    setDetailMounted(true);
  }, []);

  const markSeen = useCallback((ids: string[]) => {
    if (ids.length === 0) return;
    setSeenIds((prev) => {
      let changed = false;
      const next = new Set(prev);
      for (const id of ids) {
        if (!next.has(id)) {
          next.add(id);
          changed = true;
        }
      }
      if (!changed) return prev;
      persistSeenIds(next);
      return next;
    });
  }, []);

  const markAllCurrentlyVisibleSeen = useCallback(
    (items: MemberNotification[]) => {
      markSeen(items.map((n) => n.id));
    },
    [markSeen],
  );

  const fetchNotifications = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/member/notifications");
      if (res.ok) {
        const json = (await res.json()) as { notifications: MemberNotification[] };
        setNotifications(json.notifications ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchNotifications();
    const interval = window.setInterval(fetchNotifications, 45_000);
    const onFocus = () => void fetchNotifications();
    window.addEventListener("focus", onFocus);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener("focus", onFocus);
    };
  }, [fetchNotifications]);

  useEffect(() => {
    if (menuOpen) fetchNotifications();
  }, [menuOpen, fetchNotifications]);

  useEffect(() => {
    if (!menuOpen) return;
    markAllCurrentlyVisibleSeen(notifications);
  }, [menuOpen, notifications, markAllCurrentlyVisibleSeen]);

  useEffect(() => {
    if (!menuOpen) return;
    const onDown = (e: PointerEvent) => {
      if (selectedNotification) return;
      if (!notificationsRef.current?.contains(e.target as Node)) setMenuOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [menuOpen, selectedNotification]);

  function selectNotification(n: MemberNotification) {
    setMenuOpen(false);
    setSelectedNotification(n);
  }

  const newSinceLastSeenCount = useMemo(() => {
    if (menuOpen) return 0;
    return notifications.filter((n) => !seenIds.has(n.id)).length;
  }, [notifications, seenIds, menuOpen]);

  function toggleNotifications() {
    setMenuOpen((open) => !open);
  }

  return (
    <div className={`flex shrink-0 items-center gap-2 ${className ?? ""}`}>
      {trailing}
      <TelegramHeaderLink />
      <AppDownloadHeaderMenu />
      <div ref={notificationsRef} className="relative">
        <button
          type="button"
          onClick={toggleNotifications}
          aria-haspopup="true"
          aria-expanded={menuOpen}
          className="relative flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-[var(--color-card)] shadow-[0_0_0_1px_rgba(15,23,42,0.06),0_4px_12px_rgba(15,23,42,0.06)] ring-1 ring-slate-200/90 transition active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--color-ring)]"
          aria-label={
            newSinceLastSeenCount > 0
              ? `Notifications, ${newSinceLastSeenCount} new`
              : "Notifications"
          }
        >
          <Bell className="h-4 w-4 text-[var(--color-foreground)]" />
          {newSinceLastSeenCount > 0 ? (
            <span className="absolute -right-0.5 -top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold leading-none text-white ring-2 ring-[var(--color-card)]">
              {newSinceLastSeenCount > 9 ? "9+" : newSinceLastSeenCount}
            </span>
          ) : null}
        </button>

        <AnimatePresence>
          {menuOpen ? (
            <motion.div
              role="dialog"
              aria-label="Notifications"
              initial={{ opacity: 0, y: -6, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6, scale: 0.96 }}
              transition={{ duration: 0.15 }}
              className="absolute right-0 top-full z-50 mt-2 origin-top-right overflow-hidden rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] shadow-[0_16px_48px_rgba(15,23,42,0.14)]"
            >
              <MemberNotificationsPanel
                notifications={notifications}
                loading={loading}
                onSelectNotification={selectNotification}
              />
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
      {detailMounted && selectedNotification
        ? createPortal(
            <AnimatePresence>
              {selectedNotification ? (
                <NotificationDetailModal
                  key={selectedNotification.id}
                  notification={selectedNotification}
                  onClose={() => setSelectedNotification(null)}
                />
              ) : null}
            </AnimatePresence>,
            document.body,
          )
        : null}
      {showProfile ? <ProfileMenu /> : null}
    </div>
  );
}