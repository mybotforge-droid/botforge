"use client";

import Image from "next/image";
import { useState } from "react";
import {
  ArrowRight,
  Check,
  Smartphone,
  UserRound,
  Wallet,
} from "lucide-react";
import { SlideSheet } from "@/components/member/SlideSheet";
import { SheetCloseButton } from "@/components/member/SheetCloseButton";
import {
  sheetAccent,
  sheetForm,
  sheetHint,
  sheetIconWrap,
  sheetLabel,
  sheetSubmit,
  sheetTitle,
} from "@/components/member/sheet-ui";
import { AlertDialog } from "@/components/member/AlertDialog";
import { MIN_TOPUP_PHP } from "@/lib/plans";
import { filterPayerNameLetters, filterPhMobileDigits } from "@/lib/starpago";
import { cn } from "@/lib/utils";

type Props = {
  open: boolean;
  onClose: () => void;
};

const QUICK_AMOUNTS = [500, 1000, 5000] as const;

const PAYMENT_METHODS = {
  gcash: { src: "/payments/gcash.png", alt: "GCash", label: "GCash" },
  maya: { src: "/payments/maya.png", alt: "Maya", label: "Maya" },
} as const;

export function TopupSheet({ open, onClose }: Props) {
  const [amount, setAmount] = useState(String(MIN_TOPUP_PHP));
  const [method, setMethod] = useState<"gcash" | "maya">("gcash");
  const bucket = "deposit" as const;
  const [mobile, setMobile] = useState("");
  const [accountName, setAccountName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function addToAmount(delta: number) {
    const current = Number(amount);
    const base = Number.isFinite(current) && current > 0 ? current : 0;
    setAmount(String(base + delta));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const res = await fetch("/api/wallet/topup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        amount: Number(amount),
        method,
        target_bucket: bucket,
        mobile,
        account_name: accountName,
      }),
    });
    const json = (await res.json()) as { error?: string; payment_link?: string };
    setLoading(false);
    if (!res.ok) {
      setError(json.error ?? "Could not start payment");
      return;
    }
    if (json.payment_link) {
      window.location.href = json.payment_link;
    }
  }

  return (
    <>
      <SlideSheet open={open} onClose={onClose} maxHeight="three-quarters">
        <form onSubmit={submit} className={cn(sheetForm, "space-y-4 pb-5")}>
          <div className="relative pt-1">
            <div className="absolute right-0 top-0 z-10">
              <SheetCloseButton onClick={onClose} />
            </div>
            <div className="flex gap-3 pr-11">
              <span className={cn(sheetIconWrap, "h-12 w-12 rounded-2xl")}>
                <Wallet className="h-6 w-6" strokeWidth={2.25} />
              </span>
              <div className="min-w-0 pt-0.5">
                <h2 className={cn(sheetTitle, "text-xl")}>Top Up</h2>
                <p className={cn(sheetHint, "mt-1")}>
                  Funds are added to your <span className={sheetAccent}>deposit balance</span>.
                </p>
              </div>
            </div>
          </div>

          <div>
            <label className={sheetLabel} htmlFor="topup-amount">
              Amount (min ₱{MIN_TOPUP_PHP})
            </label>
            <div className="flex overflow-hidden rounded-2xl border-2 border-indigo-200/90 bg-white shadow-sm focus-within:border-indigo-400 focus-within:ring-2 focus-within:ring-indigo-500/15">
              <div className="flex min-w-0 flex-1 items-center gap-1.5 px-3 py-2.5">
                <span className="text-lg font-bold text-indigo-600">₱</span>
                <input
                  id="topup-amount"
                  type="number"
                  min={MIN_TOPUP_PHP}
                  required
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="min-w-0 flex-1 border-0 bg-transparent text-lg font-bold tabular-nums text-[var(--color-foreground)] outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                />
              </div>
              <div className="flex shrink-0 items-center gap-1 border-l border-indigo-100 bg-indigo-50/50 px-2 py-2">
                {QUICK_AMOUNTS.map((delta) => (
                  <button
                    key={delta}
                    type="button"
                    onClick={() => addToAmount(delta)}
                    className="cursor-pointer rounded-lg bg-indigo-100/90 px-2 py-1 text-[10px] font-bold text-indigo-700 transition hover:bg-indigo-200"
                  >
                    +{delta === 5000 ? "5,000" : delta.toLocaleString("en-US")}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div>
            <p className={cn(sheetLabel, "mb-2")}>Payment method</p>
            <div className="grid grid-cols-2 gap-2.5">
              {(["gcash", "maya"] as const).map((m) => {
                const selected = method === m;
                const meta = PAYMENT_METHODS[m];
                return (
                  <button
                    key={m}
                    type="button"
                    aria-label={meta.label}
                    aria-pressed={selected}
                    onClick={() => setMethod(m)}
                    className={cn(
                      "relative flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 bg-white px-3 py-4 transition active:scale-[0.98]",
                      selected
                        ? "border-indigo-400 shadow-[0_8px_24px_rgba(79,70,229,0.18)] ring-2 ring-indigo-500/25"
                        : "border-slate-100 hover:border-slate-200",
                    )}
                  >
                    {selected ? (
                      <span className="absolute right-2 top-2 flex h-5 w-5 items-center justify-center rounded-full bg-indigo-600 text-white">
                        <Check className="h-3 w-3" strokeWidth={3} />
                      </span>
                    ) : null}
                    <div className="relative h-10 w-full max-w-[9.5rem]">
                      <Image
                        src={meta.src}
                        alt={meta.alt}
                        fill
                        className="object-contain object-center"
                        sizes="152px"
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="relative">
            <Smartphone
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              strokeWidth={2}
            />
            <input
              required
              type="tel"
              inputMode="numeric"
              maxLength={11}
              pattern="09[0-9]{9}"
              placeholder="Mobile 09XXXXXXXXX"
              value={mobile}
              onChange={(e) => setMobile(filterPhMobileDigits(e.target.value))}
              className="w-full rounded-2xl border border-[var(--color-border)] bg-[var(--color-muted)]/50 py-3 pl-10 pr-3 text-[var(--color-foreground)] outline-none transition placeholder:text-slate-400 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div className="relative">
            <UserRound
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              strokeWidth={2}
            />
            <input
              required
              placeholder="Name on e-wallet (letters only)"
              value={accountName}
              onChange={(e) => setAccountName(filterPayerNameLetters(e.target.value))}
              className="w-full rounded-2xl border border-[var(--color-border)] bg-[var(--color-muted)]/50 py-3 pl-10 pr-3 text-[var(--color-foreground)] outline-none transition placeholder:text-slate-400 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className={cn(
              sheetSubmit,
              "flex items-center justify-center gap-2 px-5 py-3.5 text-base",
            )}
          >
            <Wallet className="h-5 w-5 shrink-0" strokeWidth={2.25} />
            <span className="flex-1 text-center">
              {loading ? "Starting…" : "Continue to Payment"}
            </span>
            <ArrowRight className="h-5 w-5 shrink-0" strokeWidth={2.5} />
          </button>
        </form>
      </SlideSheet>
      <AlertDialog
        open={error != null}
        onClose={() => setError(null)}
        title="Top up failed"
        message={error}
      />
    </>
  );
}