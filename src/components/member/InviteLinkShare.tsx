"use client";

import { useCallback, useEffect, useState } from "react";
import { Check, Copy, Share2 } from "lucide-react";
import QRCode from "qrcode";
import { buildInviteShareMessage } from "@/lib/invite-share-message";
import { SIGNUP_BONUS_PHP } from "@/lib/plans";
import {
  downloadInviteShareBlob,
  renderInviteShareCardPng,
} from "@/lib/invite-share-card";
import { cn } from "@/lib/utils";

type Variant = "light" | "dark";

type Props = {
  inviteUrl: string;
  referralCode?: string;
  variant?: Variant;
  className?: string;
};

export function InviteLinkShare({
  inviteUrl,
  referralCode,
  variant = "light",
  className,
}: Props) {
  const [qrSrc, setQrSrc] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [shareHint, setShareHint] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void QRCode.toDataURL(inviteUrl, {
      width: 220,
      margin: 1,
      errorCorrectionLevel: "M",
      color: {
        dark: variant === "dark" ? "#e0f2fe" : "#0f172a",
        light: variant === "dark" ? "#061a47" : "#ffffff",
      },
    }).then((dataUrl) => {
      if (!cancelled) setQrSrc(dataUrl);
    });
    return () => {
      cancelled = true;
    };
  }, [inviteUrl, variant]);

  const shareCaption = buildInviteShareMessage(inviteUrl, referralCode);

  const shareWithImage = useCallback(async () => {
    setSharing(true);
    setShareHint(null);
    try {
      const blob = await renderInviteShareCardPng(inviteUrl, referralCode);
      const file = new File([blob], "botforge-invite.png", { type: "image/png" });
      const payload: ShareData = {
        title: "Join BOTFORGE",
        text: shareCaption,
        files: [file],
      };

      if (typeof navigator.share === "function") {
        if (!navigator.canShare || navigator.canShare(payload)) {
          await navigator.share(payload);
          return;
        }
        const filesOnly: ShareData = { files: [file] };
        if (!navigator.canShare || navigator.canShare(filesOnly)) {
          await navigator.share(filesOnly);
          await navigator.clipboard.writeText(shareCaption);
          setShareHint("Caption copied — paste it with your post.");
          return;
        }
      }

      downloadInviteShareBlob(blob);
      await navigator.clipboard.writeText(shareCaption);
      setShareHint(
        "Invite image saved and caption copied. Create a Facebook post, attach the image, and paste the caption.",
      );
    } catch (e) {
      if (e instanceof Error && e.name === "AbortError") return;
      setShareHint("Could not share. Try again or copy the link instead.");
    } finally {
      setSharing(false);
    }
  }, [inviteUrl, referralCode, shareCaption]);

  const copyLink = useCallback(async () => {
    await navigator.clipboard.writeText(shareCaption);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }, [shareCaption]);

  const isDark = variant === "dark";

  return (
    <div className={cn("space-y-4", className)}>
      <div
        className={cn(
          "flex flex-col items-center rounded-2xl border px-4 py-4 sm:flex-row sm:items-stretch sm:gap-4",
          isDark
            ? "border-sky-400/35 bg-[#061a47]/80"
            : "border-[var(--color-border)] bg-[var(--color-muted)]/30",
        )}
      >
        <div
          className={cn(
            "flex shrink-0 items-center justify-center rounded-xl p-2",
            isDark ? "bg-white/95" : "bg-white shadow-sm",
          )}
        >
          {qrSrc ? (
            // eslint-disable-next-line @next/next/no-img-element -- data URL from qrcode
            <img
              src={qrSrc}
              alt="QR code for your invite link"
              width={220}
              height={220}
              className="h-[180px] w-[180px] sm:h-[200px] sm:w-[200px]"
            />
          ) : (
            <div
              className="h-[180px] w-[180px] animate-pulse rounded-lg bg-slate-200 sm:h-[200px] sm:w-[200px]"
              aria-hidden
            />
          )}
        </div>
        <div className="mt-3 flex min-w-0 flex-1 flex-col justify-center sm:mt-0">
          <p
            className={cn(
              "text-xs font-semibold uppercase tracking-wide",
              isDark ? "text-sky-200/70" : "text-[var(--color-muted-foreground)]",
            )}
          >
            Scan to join · ₱{SIGNUP_BONUS_PHP} bonus
          </p>
          {referralCode ? (
            <p
              className={cn(
                "mt-1 font-mono text-lg font-bold tracking-wide",
                isDark ? "text-white" : "text-[var(--color-foreground)]",
              )}
            >
              {referralCode}
            </p>
          ) : null}
          <p
            className={cn(
              "mt-2 text-xs leading-relaxed",
              isDark ? "text-sky-100/80" : "text-[var(--color-muted-foreground)]",
            )}
          >
            I&apos;m earning with BOTFORGE — join my team and get ₱{SIGNUP_BONUS_PHP} when you
            sign up. Facebook share sends a ready-made image with this QR.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => void copyLink()}
          className={cn(
            "inline-flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-semibold transition active:scale-[0.98]",
            isDark
              ? "border-sky-400/45 bg-[#0b1d4d]/80 text-white"
              : "border-[var(--color-border)] bg-[var(--color-card)] text-[var(--color-foreground)]",
          )}
        >
          {copied ? (
            <Check className="h-4 w-4 text-emerald-500" />
          ) : (
            <Copy className="h-4 w-4 opacity-70" />
          )}
          {copied ? "Caption copied" : "Copy invite message"}
        </button>
        <button
          type="button"
          disabled={sharing}
          onClick={() => void shareWithImage()}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#1877F2] px-3 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#166fe0] active:scale-[0.98] disabled:opacity-60"
        >
          <Share2 className={cn("h-4 w-4", sharing && "animate-pulse")} />
          {sharing ? "Preparing…" : "Share on Facebook"}
        </button>
      </div>

      {shareHint ? (
        <p
          className={cn(
            "rounded-xl border px-3 py-2 text-xs leading-relaxed",
            isDark
              ? "border-sky-400/30 bg-sky-950/40 text-sky-100"
              : "border-violet-200 bg-violet-50 text-violet-900",
          )}
          role="status"
        >
          {shareHint}
        </p>
      ) : null}
    </div>
  );
}