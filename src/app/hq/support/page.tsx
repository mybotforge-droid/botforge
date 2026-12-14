"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Loader2, Paperclip } from "lucide-react";
import { formatDateManila } from "@/lib/format";
import type { HqSupportTicketRow, SupportTicketDetail } from "@/lib/support-tickets";
import { cn } from "@/lib/utils";

export default function HqSupportPage() {
  const [tickets, setTickets] = useState<HqSupportTicketRow[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<
    (SupportTicketDetail & { memberUserId: string }) | null
  >(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [reply, setReply] = useState("");
  const [image, setImage] = useState<File | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const loadList = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/hq/support/tickets");
      if (res.ok) {
        const json = (await res.json()) as { tickets: HqSupportTicketRow[] };
        setTickets(json.tickets ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  const loadDetail = useCallback(async (id: string) => {
    const res = await fetch(`/api/hq/support/tickets/${id}`);
    if (!res.ok) return;
    const json = (await res.json()) as {
      ticket: SupportTicketDetail & { memberUserId: string };
    };
    setDetail(json.ticket);
  }, []);

  useEffect(() => {
    void loadList();
  }, [loadList]);

  useEffect(() => {
    if (selectedId) void loadDetail(selectedId);
    else setDetail(null);
  }, [selectedId, loadDetail]);

  async function sendReply(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedId || !detail || detail.status === "closed") return;
    setBusy(true);
    try {
      const fd = new FormData();
      fd.set("body", reply);
      if (image) fd.set("image", image);
      const res = await fetch(`/api/hq/support/tickets/${selectedId}/messages`, {
        method: "POST",
        body: fd,
      });
      if (res.ok) {
        setReply("");
        setImage(null);
        await loadDetail(selectedId);
        await loadList();
      }
    } finally {
      setBusy(false);
    }
  }

  async function closeTicket() {
    if (!selectedId) return;
    setBusy(true);
    try {
      await fetch(`/api/hq/support/tickets/${selectedId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "close" }),
      });
      await loadDetail(selectedId);
      await loadList();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-6xl space-y-4 p-4 md:p-6">
      <header>
        <h1 className="text-xl font-bold text-white">Support tickets</h1>
        <p className="text-sm text-slate-400">Reply to members until a ticket is closed.</p>
      </header>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
        <div className="rounded-2xl border border-white/10 bg-white/[0.03]">
          {loading ? (
            <p className="p-6 text-center text-sm text-slate-400">Loading…</p>
          ) : tickets.length === 0 ? (
            <p className="p-6 text-center text-sm text-slate-400">No tickets.</p>
          ) : (
            <ul className="divide-y divide-white/10">
              {tickets.map((t) => (
                <li key={t.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedId(t.id)}
                    className={cn(
                      "w-full px-4 py-3 text-left transition hover:bg-white/[0.04]",
                      selectedId === t.id && "bg-sky-500/10",
                    )}
                  >
                    <p className="truncate text-sm font-semibold text-slate-100">{t.subject}</p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {t.status} · {formatDateManila(t.updatedAt)}
                    </p>
                    <Link
                      href={`/hq/members/${t.memberUserId}`}
                      onClick={(e) => e.stopPropagation()}
                      className="text-[10px] text-sky-400 hover:underline"
                    >
                      View member
                    </Link>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
          {!detail ? (
            <p className="py-12 text-center text-sm text-slate-500">Select a ticket</p>
          ) : (
            <>
              <div className="flex flex-wrap items-start justify-between gap-2 border-b border-white/10 pb-3">
                <div>
                  <h2 className="text-lg font-semibold text-white">{detail.subject}</h2>
                  <p className="text-xs text-slate-500">{detail.status}</p>
                </div>
                {detail.status === "open" ? (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void closeTicket()}
                    className="rounded-lg border border-amber-400/40 px-3 py-1.5 text-xs font-semibold text-amber-200"
                  >
                    Close ticket
                  </button>
                ) : null}
              </div>

              <ul className="mt-4 max-h-[min(55vh,28rem)] space-y-3 overflow-y-auto">
                {detail.messages.map((m) => (
                  <li
                    key={m.id}
                    className={cn(
                      "rounded-xl px-3 py-2",
                      m.authorRole === "support"
                        ? "bg-sky-500/15 text-slate-100"
                        : "bg-white/5 text-slate-200",
                    )}
                  >
                    <p className="text-[10px] font-bold uppercase text-slate-500">
                      {m.authorRole === "support" ? "Support" : "Member"}
                    </p>
                    {m.body ? <p className="mt-1 whitespace-pre-wrap text-sm">{m.body}</p> : null}
                    {m.imageUrl ? (
                      <a href={m.imageUrl} target="_blank" rel="noopener noreferrer">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={m.imageUrl} alt="" className="mt-2 max-h-40 rounded-lg" />
                      </a>
                    ) : null}
                    <p className="mt-1 text-[10px] text-slate-500">
                      {formatDateManila(m.createdAt)}
                    </p>
                  </li>
                ))}
              </ul>

              {detail.status === "open" ? (
                <form onSubmit={sendReply} className="mt-4 space-y-2 border-t border-white/10 pt-4">
                  <textarea
                    value={reply}
                    onChange={(e) => setReply(e.target.value)}
                    rows={3}
                    className="w-full rounded-xl border border-white/15 bg-black/30 px-3 py-2 text-sm text-white outline-none"
                    placeholder="Reply to member…"
                  />
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => setImage(e.target.files?.[0] ?? null)}
                  />
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => fileRef.current?.click()}
                      className="inline-flex items-center gap-1 text-xs text-sky-300"
                    >
                      <Paperclip className="h-3.5 w-3.5" />
                      {image ? image.name : "Attach image"}
                    </button>
                  </div>
                  <button
                    type="submit"
                    disabled={busy || (!reply.trim() && !image)}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-sky-500 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
                  >
                    {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                    Send reply
                  </button>
                </form>
              ) : (
                <p className="mt-4 text-center text-xs text-slate-500">Ticket closed</p>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}