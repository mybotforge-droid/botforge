"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { X } from "lucide-react";
import type { LocationMemberRow } from "@/lib/hq/location-report";
import { EmptyState, MemberCell, StatusBadge } from "@/components/hq/ui";
import { dateTime } from "@/lib/hq/format";
import { planBySlug } from "@/lib/plans";

const PAGE_SIZE = 50;

type Props = {
  open: boolean;
  onClose: () => void;
  province: string;
  city?: string | null;
  title: string;
};

export function LocationMembersSheet({
  open,
  onClose,
  province,
  city,
  title,
}: Props) {
  const [rows, setRows] = useState<LocationMemberRow[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchPage = useCallback(
    async (offset: number, append: boolean) => {
      const params = new URLSearchParams({
        province,
        limit: String(PAGE_SIZE),
        offset: String(offset),
      });
      if (city != null && city !== "") params.set("city", city);
      const res = await fetch(
        `/api/hq/reports/locations/members?${params}`,
        { cache: "no-store" },
      );
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(body.error ?? "Could not load members.");
      }
      const data = (await res.json()) as { total: number; rows: LocationMemberRow[] };
      setTotal(Number(data.total));
      setRows((prev) =>
        append ? [...prev, ...(data.rows ?? [])] : (data.rows ?? []),
      );
    },
    [province, city],
  );

  useEffect(() => {
    if (!open) {
      setRows([]);
      setTotal(0);
      setError(null);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setError(null);
    fetchPage(0, false)
      .catch((e) => {
        if (!cancelled) setError(e instanceof Error ? e.message : "Failed");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, fetchPage]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const hasMore = rows.length < total;

  return (
    <div className="fixed inset-0 z-[80] flex justify-end">
      <button
        type="button"
        aria-label="Close"
        className="absolute inset-0 bg-black/50"
        onClick={onClose}
      />
      <aside className="relative flex h-full w-full max-w-lg flex-col border-l border-white/10 bg-[#070f22] shadow-2xl">
        <header className="flex items-start justify-between gap-3 border-b border-white/10 px-4 py-4">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Members
            </p>
            <h2 className="mt-0.5 text-lg font-bold text-white">{title}</h2>
            <p className="mt-1 text-xs text-slate-400">
              {loading ? "Loading…" : `${total.toLocaleString()} member${total === 1 ? "" : "s"}`}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-400 hover:bg-white/5 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto p-4">
          {error ? (
            <EmptyState title="Could not load" text={error} />
          ) : loading && rows.length === 0 ? (
            <p className="text-sm text-slate-400">Loading members…</p>
          ) : rows.length === 0 ? (
            <EmptyState title="No members" text="No members in this area." />
          ) : (
            <ul className="space-y-2">
              {rows.map((row) => {
                const plan = planBySlug(row.plan_slug);
                return (
                  <li
                    key={row.id}
                    className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <MemberCell
                        code={row.member_code}
                        name={row.display_name}
                        href={`/hq/members/${row.id}`}
                      />
                      <Link
                        href={`/hq/members/${row.id}`}
                        className="shrink-0 text-xs font-semibold text-sky-300 hover:text-sky-200"
                      >
                        Open
                      </Link>
                    </div>
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <StatusBadge status="processing" label={plan?.name ?? row.plan_slug} />
                      <StatusBadge status={row.agent_status} label={`Agent: ${row.agent_status}`} />
                      <span className="text-xs text-slate-500">{dateTime(row.created_at)}</span>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

          {hasMore && !loading && !error ? (
            <button
              type="button"
              disabled={loadingMore}
              onClick={() => {
                setLoadingMore(true);
                fetchPage(rows.length, true)
                  .catch((e) =>
                    setError(e instanceof Error ? e.message : "Failed"),
                  )
                  .finally(() => setLoadingMore(false));
              }}
              className="mt-4 w-full rounded-xl border border-white/10 py-2.5 text-sm font-semibold text-sky-200 hover:bg-white/5 disabled:opacity-50"
            >
              {loadingMore ? "Loading…" : `Load more (${rows.length} of ${total})`}
            </button>
          ) : null}
        </div>
      </aside>
    </div>
  );
}