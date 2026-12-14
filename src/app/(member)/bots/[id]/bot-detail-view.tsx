"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, Check, Save } from "lucide-react";
import { MintHeader } from "@/components/mint/MintHeader";
import { BotStatusChip } from "@/components/user-bots/BotStatusChip";
import { formatPhp, formatDateManila } from "@/lib/format";
import { estimated90DaysFromDaily } from "@/lib/user-bots/money";
import {
  BOT_NAME_MAX,
  BOT_NAME_MIN,
  validateBotName,
} from "@/lib/user-bots/names";
import { iconForBotType } from "@/lib/user-bots/catalog";
import { cn } from "@/lib/utils";

type Detail = {
  id: string;
  botName: string;
  status: string;
  purchasePrice: number;
  dailyEarnings: number;
  durationDays: number;
  accumulatedEarnings: number;
  createdAt: string;
  endsAt: string;
  avatarId: string;
  type: {
    name: string;
    icon: string;
    description: string;
    skills: string[];
  };
  avatar: { imageUrl: string; name: string };
  recentEarnings: {
    id: string;
    amount: number;
    description: string | null;
    createdAt: string;
  }[];
};

type AvatarOption = { id: string; name: string; imageUrl: string };

export function BotDetailView({ botId }: { botId: string }) {
  const [detail, setDetail] = useState<Detail | null>(null);
  const [avatars, setAvatars] = useState<AvatarOption[]>([]);
  const [botName, setBotName] = useState("");
  const [avatarId, setAvatarId] = useState("");
  const [nameStatus, setNameStatus] = useState<
    "idle" | "checking" | "available" | "duplicate" | "invalid"
  >("idle");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    const [detailRes, listRes] = await Promise.all([
      fetch(`/api/member/user-bots/${botId}`),
      fetch("/api/member/user-bots?catalog=1"),
    ]);
    if (!detailRes.ok) {
      setError("Bot not found.");
      return;
    }
    const d = (await detailRes.json()) as Detail;
    setDetail(d);
    setBotName(d.botName);
    setAvatarId(d.avatarId);
    if (listRes.ok) {
      const list = (await listRes.json()) as {
        catalog?: { avatars: AvatarOption[] };
      };
      setAvatars(list.catalog?.avatars ?? []);
    }
  }, [botId]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!detail) return;
    if (botName.trim() === detail.botName) {
      setNameStatus("available");
      return;
    }
    const v = validateBotName(botName);
    if (!v.ok) {
      setNameStatus("invalid");
      return;
    }
    setNameStatus("checking");
    const t = window.setTimeout(async () => {
      const res = await fetch(
        `/api/member/user-bots/name-available?name=${encodeURIComponent(botName.trim())}&excludeBotId=${botId}`,
      );
      const data = (await res.json()) as { available: boolean };
      setNameStatus(data.available ? "available" : "duplicate");
    }, 400);
    return () => window.clearTimeout(t);
  }, [botName, botId, detail]);

  const dirty =
    detail &&
    (botName.trim() !== detail.botName || avatarId !== detail.avatarId);

  const canSave =
    !!dirty &&
    nameStatus === "available" &&
    validateBotName(botName).ok &&
    !saving;

  async function save() {
    if (!canSave) return;
    setSaving(true);
    setMessage(null);
    setError(null);
    try {
      const res = await fetch(`/api/member/user-bots/${botId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          botName: botName.trim(),
          avatarId,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Update failed");
        return;
      }
      setMessage("Changes saved.");
      await load();
    } catch {
      setError("Update failed.");
    } finally {
      setSaving(false);
    }
  }

  if (error && !detail) {
    return (
      <div className="my-bots-surface flex min-h-0 flex-1 flex-col px-4 py-6">
        <p className="text-rose-600">{error}</p>
        <Link href="/bots" className="mt-4 text-violet-700 font-semibold">
          Back to My Bots
        </Link>
      </div>
    );
  }

  if (!detail) {
    return (
      <div className="my-bots-surface flex min-h-0 flex-1 flex-col pb-2">
        <MintHeader variant="title" title="Bot details" showProfile />
        <div className="mx-4 mt-6 my-bots-card h-64 animate-pulse" />
      </div>
    );
  }

  const TypeIcon = iconForBotType(detail.type.icon);
  const estimated90 = estimated90DaysFromDaily(detail.dailyEarnings);

  return (
    <div className="my-bots-surface flex min-h-0 flex-1 flex-col pb-2">
      <MintHeader variant="title" title="Bot details" showProfile />

      <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-24 pt-2">
        <Link
          href="/bots"
          className="mb-3 inline-flex items-center gap-1 text-sm font-semibold text-violet-700"
        >
          <ArrowLeft className="h-4 w-4" />
          My Bots
        </Link>

        <div className="my-bots-card p-4">
          <div className="flex items-start gap-3">
            <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-2xl border border-[var(--mybots-border)] bg-white p-1">
              <Image
                src={detail.avatar.imageUrl}
                alt=""
                fill
                className="object-contain"
                sizes="64px"
              />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <TypeIcon className="h-4 w-4 text-violet-600" />
                <span className="text-sm text-[var(--mybots-muted)]">
                  {detail.type.name}
                </span>
              </div>
              <BotStatusChip status={detail.status} />
            </div>
          </div>

          <label className="mt-5 block text-sm font-semibold">Bot name</label>
          <input
            value={botName}
            onChange={(e) => setBotName(e.target.value)}
            maxLength={BOT_NAME_MAX}
            className="mt-2 w-full rounded-xl border border-[var(--mybots-border)] px-3 py-2.5 text-sm"
          />
          {nameStatus === "available" && dirty ? (
            <p className="mt-1 text-xs text-[var(--mybots-success)]">
              Bot name is available.
            </p>
          ) : null}
          {nameStatus === "duplicate" ? (
            <p className="mt-1 text-xs text-rose-600">
              You already have a bot with this name.
            </p>
          ) : null}
          {nameStatus === "invalid" && botName.trim() ? (
            <p className="mt-1 text-xs text-rose-600">
              Use {BOT_NAME_MIN}–{BOT_NAME_MAX} characters.
            </p>
          ) : null}

          <p className="mt-5 text-sm font-semibold">Avatar</p>
          <div className="mt-2 grid grid-cols-5 gap-2">
            {avatars.map((a) => {
              const selected = avatarId === a.id;
              return (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => setAvatarId(a.id)}
                  className={cn(
                    "relative aspect-square overflow-hidden rounded-xl border-2 bg-white p-1",
                    selected ? "border-violet-500" : "border-[var(--mybots-border)]",
                  )}
                >
                  <Image
                    src={a.imageUrl}
                    alt={a.name}
                    fill
                    className="object-contain"
                    sizes="56px"
                  />
                  {selected ? (
                    <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-violet-600 text-white">
                      <Check className="h-3 w-3" />
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>

          {message ? (
            <p className="mt-3 text-sm text-[var(--mybots-success)]">{message}</p>
          ) : null}
          {error ? (
            <p className="mt-3 text-sm text-rose-600">{error}</p>
          ) : null}

          <button
            type="button"
            disabled={!canSave}
            onClick={() => void save()}
            className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand-gradient py-3 text-sm font-bold text-white disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            {saving ? "Saving…" : "Save changes"}
          </button>
        </div>

        <div className="my-bots-card mt-4 space-y-3 p-4 text-sm">
          <h2 className="font-bold">Financial snapshot</h2>
          <p className="text-[var(--mybots-muted)]">{detail.type.description}</p>
          <dl className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <dt className="text-[var(--mybots-muted)]">Bot cost (at purchase)</dt>
              <dd className="font-bold">{formatPhp(detail.purchasePrice)}</dd>
            </div>
            <div>
              <dt className="text-[var(--mybots-muted)]">Daily Earnings</dt>
              <dd className="font-bold text-[var(--mybots-success)]">
                {formatPhp(detail.dailyEarnings)}
              </dd>
            </div>
            <div>
              <dt className="text-[var(--mybots-muted)]">Duration</dt>
              <dd className="font-bold">{detail.durationDays} days</dd>
            </div>
            <div>
              <dt className="text-[var(--mybots-muted)]">Estimated (90 days)</dt>
              <dd className="font-bold">{formatPhp(estimated90)}</dd>
            </div>
            <div>
              <dt className="text-[var(--mybots-muted)]">Accumulated</dt>
              <dd className="font-bold">
                {formatPhp(detail.accumulatedEarnings)}
              </dd>
            </div>
            <div>
              <dt className="text-[var(--mybots-muted)]">Created</dt>
              <dd className="font-bold">{formatDateManila(detail.createdAt)}</dd>
            </div>
            <div className="col-span-2">
              <dt className="text-[var(--mybots-muted)]">Ends</dt>
              <dd className="font-bold">{formatDateManila(detail.endsAt)}</dd>
            </div>
          </dl>
          <ul className="list-inside list-disc text-xs text-[var(--mybots-muted)]">
            {detail.type.skills.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
        </div>

        <div className="my-bots-card mt-4 p-4">
          <h2 className="text-sm font-bold">Recent earnings</h2>
          {detail.recentEarnings.length === 0 ? (
            <p className="mt-2 text-sm text-[var(--mybots-muted)]">
              No earnings recorded yet.
            </p>
          ) : (
            <ul className="mt-3 space-y-2 text-sm">
              {detail.recentEarnings.map((e) => (
                <li
                  key={e.id}
                  className="flex justify-between border-b border-[var(--mybots-border)] pb-2"
                >
                  <span>
                    {e.description ?? "Earning"}{" "}
                    <span className="text-xs text-[var(--mybots-muted)]">
                      {formatDateManila(e.createdAt)}
                    </span>
                  </span>
                  <span className="font-semibold text-[var(--mybots-success)]">
                    {formatPhp(e.amount)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}