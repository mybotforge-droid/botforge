"use client";

import Link from "next/link";
import { Bell, ChevronRight, Headphones } from "lucide-react";
import { formatDateManila } from "@/lib/format";
import type { MemberNotification } from "@/lib/member-notifications";
import { cn } from "@/lib/utils";

type Props = {
  notifications: MemberNotification[];
  loading: boolean;
  onClose: () => void;
  onMarkRead: (id: string) => void;
};

/** Notification list for the header dropdown (not a bottom sheet). */
export function MemberNotificationsPanel({
  notifications,
  loading,
  onClose,
  onMarkRead,
}: Props) {
  return (
    <div className="flex max-h-[min(70vh,22rem)] w-[min(calc(100vw-2rem),20rem)] flex-col">
      <div className="shrink-0 border-b border-[var(--color-border)] px-4 py-3">
        <h2 className="text-lg font-bold text-[var(--color-foreground)]">Notifications</h2>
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
              const row = (
                <>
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
                  <div className="min-w-0 flex-1 text-left">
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
                  {n.href ? (
                    <ChevronRight className="h-4 w-4 shrink-0 self-center text-slate-300" />
                  ) : null}
                </>
              );

              const rowClass = cn(
                "flex w-full gap-3 rounded-xl px-2 py-2.5 transition",
                "hover:bg-[var(--color-muted)]/60",
              );

              return (
                <li key={n.id}>
                  {n.href ? (
                    <Link
                      href={n.href}
                      onClick={() => {
                        onMarkRead(n.id);
                        onClose();
                      }}
                      className={rowClass}
                    >
                      {row}
                    </Link>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onMarkRead(n.id)}
                      className={cn(rowClass, "text-left")}
                    >
                      {row}
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}

/** @deprecated Use MemberNotificationsPanel in the header dropdown. */
export const MemberNotificationsSheet = MemberNotificationsPanel;