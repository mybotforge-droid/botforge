"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  ImagePlus,
  Loader2,
  MessageSquarePlus,
  Paperclip,
  X,
} from "lucide-react";
import { formatDateManila } from "@/lib/format";
import type {
  SupportTicketDetail,
  SupportTicketSummary,
} from "@/lib/support-tickets";
import { cn } from "@/lib/utils";
import { BotforgePageLoader } from "@/components/member/BotforgePageLoader";

type View = "list" | "create" | "detail";

function StatusBadge({ status }: { status: "open" | "closed" }) {
  return (
    <span
      className={cn(
        "rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide",
        status === "open"
          ? "bg-emerald-100 text-emerald-800"
          : "bg-slate-200 text-slate-600",
      )}
    >
      {status === "open" ? "Open" : "Closed"}
    </span>
  );
}

function ImagePreview({ file, onClear }: { file: File; onClear: () => void }) {
  const url = useMemo(() => URL.createObjectURL(file), [file]);
  useEffect(() => () => URL.revokeObjectURL(url), [url]);

  return (
    <div className="relative inline-block">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={url}
        alt=""
        className="h-20 w-20 rounded-xl object-cover"
      />
      <button
        type="button"
        onClick={onClear}
        className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full bg-rose-500 text-white"
        aria-label="Remove image"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

function MessageBubble({
  authorRole,
  body,
  imageUrl,
  createdAt,
}: {
  authorRole: "member" | "support";
  body: string;
  imageUrl: string | null;
  createdAt: string;
}) {
  const isSupport = authorRole === "support";
  return (
    <div
      className={cn("flex", isSupport ? "justify-start" : "justify-end")}
    >
      <div
        className={cn(
          "max-w-[92%] rounded-2xl px-3 py-2.5",
          isSupport
            ? "rounded-tl-md border border-violet-200 bg-violet-50"
            : "rounded-tr-md bg-slate-100",
        )}
      >
        <p className="text-[10px] font-semibold uppercase tracking-wide text-[var(--color-muted-foreground)]">
          {isSupport ? "Support" : "You"}
        </p>
        {body ? (
          <p className="mt-1 whitespace-pre-wrap text-sm text-[var(--color-foreground)]">
            {body}
          </p>
        ) : null}
        {imageUrl ? (
          <a href={imageUrl} target="_blank" rel="noopener noreferrer" className="mt-2 block">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={imageUrl}
              alt="Attachment"
              className="max-h-48 rounded-lg object-contain"
            />
          </a>
        ) : null}
        <p className="mt-1.5 text-[10px] text-slate-400">{formatDateManila(createdAt)}</p>
      </div>
    </div>
  );
}

export function SupportTicketsPanel() {
  const [view, setView] = useState<View>("list");
  const [tickets, setTickets] = useState<SupportTicketSummary[]>([]);
  const [detail, setDetail] = useState<SupportTicketDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [reply, setReply] = useState("");
  const [image, setImage] = useState<File | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const loadList = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/member/support/tickets");
      if (res.ok) {
        const json = (await res.json()) as { tickets: SupportTicketSummary[] };
        setTickets(json.tickets ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadList();
  }, [loadList]);

  async function openTicket(id: string) {
    setError(null);
    setBusy(true);
    try {
      const res = await fetch(`/api/member/support/tickets/${id}`);
      if (!res.ok) throw new Error("Could not load ticket");
      const json = (await res.json()) as { ticket: SupportTicketDetail };
      setDetail(json.ticket);
      setView("detail");
    } catch {
      setError("Could not load this ticket.");
    } finally {
      setBusy(false);
    }
  }

  function resetCompose() {
    setSubject("");
    setBody("");
    setReply("");
    setImage(null);
    setError(null);
  }

  async function submitCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const fd = new FormData();
      fd.set("subject", subject);
      fd.set("body", body);
      if (image) fd.set("image", image);
      const res = await fetch("/api/member/support/tickets", { method: "POST", body: fd });
      const json = (await res.json()) as { ticket?: SupportTicketDetail; error?: string };
      if (!res.ok) {
        setError(json.error === "invalid_image" ? "Use a JPG, PNG, or WebP under 5 MB." : (json.error ?? "Failed"));
        return;
      }
      resetCompose();
      await loadList();
      setDetail(json.ticket ?? null);
      setView("detail");
    } finally {
      setBusy(false);
    }
  }

  async function submitReply(e: React.FormEvent) {
    e.preventDefault();
    if (!detail) return;
    setError(null);
    setBusy(true);
    try {
      const fd = new FormData();
      fd.set("body", reply);
      if (image) fd.set("image", image);
      const res = await fetch(`/api/member/support/tickets/${detail.id}/messages`, {
        method: "POST",
        body: fd,
      });
      const json = (await res.json()) as { ticket?: SupportTicketDetail; error?: string };
      if (!res.ok) {
        setError(
          json.error === "ticket_closed"
            ? "This ticket is closed."
            : json.error === "invalid_image"
              ? "Use a JPG, PNG, or WebP under 5 MB."
              : (json.error ?? "Failed to send"),
        );
        return;
      }
      setReply("");
      setImage(null);
      setDetail(json.ticket ?? detail);
      void loadList();
    } finally {
      setBusy(false);
    }
  }

  if (view === "create") {
    return (
      <section className="rounded-3xl border border-[var(--color-border)] bg-[var(--color-card)] p-4 shadow-sm">
        <button
          type="button"
          onClick={() => {
            resetCompose();
            setView("list");
          }}
          className="mb-3 flex items-center gap-1 text-sm font-medium text-violet-600"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to tickets
        </button>
        <h2 className="text-base font-bold text-[var(--color-foreground)]">New ticket</h2>
        <p className="mt-1 text-sm text-[var(--color-muted-foreground)]">
          Describe your issue. You can attach a screenshot (optional).
        </p>
        <form onSubmit={submitCreate} className="mt-4 space-y-3">
          <label className="block">
            <span className="text-xs font-semibold uppercase tracking-wide text-[var(--color-muted-foreground)]">
              Subject
            </span>
            <input
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              required
              maxLength={120}
              className="mt-1 w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-muted)]/30 px-3 py-2.5 text-sm outline-none focus:border-violet-400"
              placeholder="Brief summary"
            />
          </label>
          <label className="block">
            <span className="text-xs font-semibold uppercase tracking-wide text-[var(--color-muted-foreground)]">
              Message
            </span>
            <textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              rows={4}
              className="mt-1 w-full resize-none rounded-xl border border-[var(--color-border)] bg-[var(--color-muted)]/30 px-3 py-2.5 text-sm outline-none focus:border-violet-400"
              placeholder="What do you need help with?"
            />
          </label>
          <div className="flex flex-wrap items-center gap-3">
            <input
              ref={fileRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              className="hidden"
              onChange={(e) => setImage(e.target.files?.[0] ?? null)}
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="inline-flex items-center gap-2 rounded-xl border border-[var(--color-border)] px-3 py-2 text-xs font-semibold text-[var(--color-foreground)]"
            >
              <ImagePlus className="h-4 w-4" />
              Add image
            </button>
            {image ? <ImagePreview file={image} onClear={() => setImage(null)} /> : null}
          </div>
          {error ? <p className="text-sm text-rose-600">{error}</p> : null}
          <button
            type="submit"
            disabled={busy}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-violet-600 py-3 text-sm font-semibold text-white disabled:opacity-60"
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            Submit ticket
          </button>
        </form>
      </section>
    );
  }

  if (view === "detail" && detail) {
    const closed = detail.status === "closed";
    return (
      <section className="rounded-3xl border border-[var(--color-border)] bg-[var(--color-card)] p-4 shadow-sm">
        <button
          type="button"
          onClick={() => {
            setDetail(null);
            setView("list");
            resetCompose();
          }}
          className="mb-3 flex items-center gap-1 text-sm font-medium text-violet-600"
        >
          <ArrowLeft className="h-4 w-4" />
          All tickets
        </button>
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h2 className="text-base font-bold text-[var(--color-foreground)]">{detail.subject}</h2>
            <p className="mt-0.5 text-xs text-[var(--color-muted-foreground)]">
              Updated {formatDateManila(detail.updatedAt)}
            </p>
          </div>
          <StatusBadge status={detail.status} />
        </div>

        <motion.ul
          className="mt-4 max-h-[min(50vh,20rem)] space-y-3 overflow-y-auto pr-1"
          layout
        >
          <AnimatePresence initial={false}>
            {detail.messages.map((m) => (
              <motion.li key={m.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}>
                <MessageBubble {...m} />
              </motion.li>
            ))}
          </AnimatePresence>
        </motion.ul>

        {closed ? (
          <p className="mt-4 rounded-xl border border-dashed border-[var(--color-border)] py-3 text-center text-sm text-[var(--color-muted-foreground)]">
            This ticket is closed. Open a new ticket if you need more help.
          </p>
        ) : (
          <form onSubmit={submitReply} className="mt-4 space-y-2 border-t border-[var(--color-border)] pt-4">
            <textarea
              value={reply}
              onChange={(e) => setReply(e.target.value)}
              rows={3}
              placeholder="Write a reply…"
              className="w-full resize-none rounded-xl border border-[var(--color-border)] bg-[var(--color-muted)]/30 px-3 py-2.5 text-sm outline-none focus:border-violet-400"
            />
            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={fileRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                className="hidden"
                onChange={(e) => setImage(e.target.files?.[0] ?? null)}
              />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-medium text-violet-600"
              >
                <Paperclip className="h-3.5 w-3.5" />
                Image
              </button>
              {image ? <ImagePreview file={image} onClear={() => setImage(null)} /> : null}
            </div>
            {error ? <p className="text-sm text-rose-600">{error}</p> : null}
            <button
              type="submit"
              disabled={busy || (!reply.trim() && !image)}
              className="w-full rounded-2xl bg-violet-600 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
            >
              {busy ? "Sending…" : "Send reply"}
            </button>
          </form>
        )}
      </section>
    );
  }

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between gap-2 px-0.5">
        <h2 className="text-sm font-bold text-[var(--color-foreground)]">My tickets</h2>
        <button
          type="button"
          onClick={() => {
            resetCompose();
            setView("create");
          }}
          className="inline-flex items-center gap-1.5 rounded-full bg-violet-600 px-3 py-1.5 text-xs font-semibold text-white"
        >
          <MessageSquarePlus className="h-3.5 w-3.5" />
          New ticket
        </button>
      </div>

      {loading ? (
        <BotforgePageLoader className="py-6" />
      ) : tickets.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-[var(--color-border)] py-10 text-center text-sm text-[var(--color-muted-foreground)]">
          No tickets yet. Create one and we&apos;ll reply here.
        </p>
      ) : (
        <ul className="space-y-2">
          {tickets.map((t) => (
            <li key={t.id}>
              <button
                type="button"
                onClick={() => void openTicket(t.id)}
                className="flex w-full items-center justify-between gap-3 rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] px-4 py-3 text-left shadow-sm transition hover:border-violet-200"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-[var(--color-foreground)]">
                    {t.subject}
                  </p>
                  <p className="mt-0.5 text-xs text-[var(--color-muted-foreground)]">
                    {t.messageCount} message{t.messageCount === 1 ? "" : "s"} ·{" "}
                    {formatDateManila(t.updatedAt)}
                  </p>
                </div>
                <StatusBadge status={t.status} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}