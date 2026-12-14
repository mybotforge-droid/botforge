"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  CalendarDays,
  Check,
  Copy,
  Hash,
  Loader2,
  Mail,
  User,
  type LucideIcon,
} from "lucide-react";
import { SubPageHeader } from "@/components/member/SubPageHeader";
import { AvatarPicker } from "@/components/member/AvatarPicker";
import { createClient } from "@/lib/supabase/client";
import { formatDateManila } from "@/lib/format";
import { cn } from "@/lib/utils";

type Account = {
  email: string;
  referralCode: string;
  displayName: string;
  avatarUrl: string | null;
  createdAt: string;
};

const MAX_NAME = 40;

const ICON_STYLES: Record<string, string> = {
  blue: "bg-sky-100 text-sky-700",
  purple: "bg-violet-100 text-violet-700",
  gold: "bg-amber-100 text-amber-800",
  green: "bg-emerald-100 text-emerald-700",
};

function InfoRow({
  icon: Icon,
  tone,
  label,
  value,
  action,
}: {
  icon: LucideIcon;
  tone: keyof typeof ICON_STYLES;
  label: string;
  value: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex items-center gap-3 px-4 py-3.5">
      <span
        className={cn(
          "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl",
          ICON_STYLES[tone],
        )}
      >
        <Icon className="h-[18px] w-[18px]" strokeWidth={2} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--color-muted-foreground)]">
          {label}
        </p>
        <p className="truncate text-sm font-semibold text-[var(--color-foreground)]">
          {value}
        </p>
      </div>
      {action}
    </div>
  );
}

const cardClass =
  "rounded-3xl border border-[var(--color-border)] bg-[var(--color-card)] shadow-[0_8px_30px_rgba(15,23,42,0.06)]";

export function AccountView() {
  const [account, setAccount] = useState<Account | null>(null);
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(async ({ data: { user } }) => {
      if (!user) return;
      const { data } = await supabase
        .from("profiles")
        .select("referral_code, display_name, avatar_url, created_at")
        .eq("id", user.id)
        .single();
      if (!data) return;
      setAccount({
        email: user.email ?? "—",
        referralCode: data.referral_code,
        displayName: data.display_name ?? "",
        avatarUrl: data.avatar_url,
        createdAt: data.created_at,
      });
      setName(data.display_name ?? "");
    });
  }, []);

  const trimmed = name.trim();
  const dirty = account !== null && trimmed !== account.displayName;
  const valid = trimmed.length >= 2 && trimmed.length <= MAX_NAME;

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!dirty || !valid) return;
    setSaving(true);
    setMessage(null);
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    const { error } = user
      ? await supabase.from("profiles").update({ display_name: trimmed }).eq("id", user.id)
      : { error: new Error("Not signed in") };
    setSaving(false);
    if (error) {
      setMessage({ ok: false, text: "Couldn't save your name. Please try again." });
      return;
    }
    setAccount((a) => (a ? { ...a, displayName: trimmed } : a));
    setName(trimmed);
    setMessage({ ok: true, text: "Display name updated." });
  }

  async function copyReferralCode() {
    if (!account) return;
    await navigator.clipboard.writeText(account.referralCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="relative flex min-h-0 flex-1 flex-col bg-[var(--color-background)]">
      <SubPageHeader title="Account Information" />
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 pb-8">
        <motion.div
          className="flex flex-col items-center gap-2 py-2"
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
        >
          <AvatarPicker
            size={104}
            avatarUrl={account?.avatarUrl ?? null}
            onChange={(url) => setAccount((a) => (a ? { ...a, avatarUrl: url } : a))}
          />
          <p className="text-xs text-[var(--color-muted-foreground)]">
            Tap to change your profile photo
          </p>
        </motion.div>

        <motion.form
          onSubmit={save}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className={cn(cardClass, "p-4")}
        >
          <label
            htmlFor="display-name"
            className="text-[10px] font-semibold uppercase tracking-wider text-[var(--color-muted-foreground)]"
          >
            Display name
          </label>
          <div className="mt-2 flex gap-2">
            <input
              id="display-name"
              value={name}
              maxLength={MAX_NAME}
              onChange={(e) => {
                setName(e.target.value);
                setMessage(null);
              }}
              placeholder="Your name"
              disabled={!account}
              className="min-w-0 flex-1 rounded-xl border border-[var(--color-border)] bg-white px-3 py-2.5 text-sm font-medium text-[var(--color-foreground)] outline-none placeholder:text-[var(--color-muted-foreground)] focus:border-violet-400 focus:ring-2 focus:ring-violet-400/25"
            />
            <motion.button
              type="submit"
              disabled={!dirty || !valid || saving}
              whileTap={{ scale: 0.97 }}
              className="flex w-[4.5rem] shrink-0 items-center justify-center rounded-xl bg-brand-gradient text-sm font-bold text-white shadow-md disabled:opacity-40"
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : "Save"}
            </motion.button>
          </div>
          <div className="mt-2 flex justify-between text-[11px]">
            <AnimatePresence mode="wait">
              {message ? (
                <motion.span
                  key={message.text}
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className={
                    message.ok ? "font-medium text-emerald-600" : "font-medium text-rose-600"
                  }
                >
                  {message.text}
                </motion.span>
              ) : (
                <span className="text-[var(--color-muted-foreground)]">
                  {trimmed.length > 0 && trimmed.length < 2 ? "At least 2 characters" : ""}
                </span>
              )}
            </AnimatePresence>
            <span className="tabular-nums text-[var(--color-muted-foreground)]">
              {name.length}/{MAX_NAME}
            </span>
          </div>
        </motion.form>

        <motion.section
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          className={cn(cardClass, "divide-y divide-[var(--color-border)]")}
        >
          <InfoRow icon={Mail} tone="blue" label="Email" value={account?.email ?? "…"} />
          <InfoRow
            icon={Hash}
            tone="purple"
            label="Referral code"
            value={account ? account.referralCode : "…"}
            action={
              <button
                type="button"
                onClick={copyReferralCode}
                aria-label="Copy referral code"
                className="rounded-xl border border-[var(--color-border)] bg-[var(--color-muted)]/50 p-2 text-[var(--color-muted-foreground)] transition hover:bg-violet-50 hover:text-violet-700"
              >
                {copied ? (
                  <Check className="h-4 w-4 text-emerald-600" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
              </button>
            }
          />
          <InfoRow
            icon={CalendarDays}
            tone="green"
            label="Member since"
            value={account ? formatDateManila(account.createdAt) : "…"}
          />
        </motion.section>

        <p className="flex items-center justify-center gap-1.5 text-center text-[11px] text-[var(--color-muted-foreground)]">
          <User className="h-3.5 w-3.5 shrink-0" />
          To change your email, contact support.
        </p>
      </div>
    </div>
  );
}