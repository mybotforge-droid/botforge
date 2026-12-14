"use client";

import { useEffect, useState } from "react";
import { Banknote, Bookmark, Landmark, Smartphone, UserRound } from "lucide-react";
import { SlideSheet } from "@/components/member/SlideSheet";
import { SheetCloseButton } from "@/components/member/SheetCloseButton";
import {
  sheetAccent,
  sheetCheckboxLabel,
  sheetCheckboxSub,
  sheetForm,
  sheetHint,
  sheetIconWrap,
  sheetLabel,
  sheetSubmit,
  sheetTitle,
} from "@/components/member/sheet-ui";
import { AlertDialog } from "@/components/member/AlertDialog";
import { EwalletMethodDropdown } from "@/components/wallet/EwalletMethodDropdown";
import {
  clearSavedWithdrawDestination,
  getSavedWithdrawDestination,
  saveWithdrawDestination,
} from "@/lib/withdraw-destination";
import {
  filterGotymeAccountDigits,
  filterPayerNameLetters,
  filterPhMobileDigits,
  GOTYME_ACCOUNT_MAX_DIGITS,
  GOTYME_ACCOUNT_MIN_DIGITS,
  GOTYME_ACCOUNT_RULE_MESSAGE,
  normalizeGotymeAccount,
  normalizePhMobile,
  validateGcashPayerName,
  type WithdrawMethod,
} from "@/lib/starpago";
import { cn } from "@/lib/utils";
import { WITHDRAWAL_FEE_PHP } from "@/lib/plans";
import { computeWithdrawalTaxAndNet } from "@/lib/withdrawals";

type Props = {
  open: boolean;
  onClose: () => void;
  maxAmount: number;
  onSuccess: () => void;
  taxExempt?: boolean;
};

function normalizeDestinationNumber(
  destinationType: WithdrawMethod,
  destinationNumber: string,
): string | null {
  if (destinationType === "gotyme") {
    return normalizeGotymeAccount(destinationNumber);
  }
  return normalizePhMobile(destinationNumber);
}

function tryPersistSaved(
  save: boolean,
  destinationType: WithdrawMethod,
  destinationNumber: string,
  destinationName: string,
) {
  if (!save) {
    clearSavedWithdrawDestination();
    return;
  }
  const normalized = normalizeDestinationNumber(
    destinationType,
    destinationNumber,
  );
  if (!normalized) return;
  const nameErr = validateGcashPayerName(destinationName);
  if (nameErr) return;
  saveWithdrawDestination({
    destinationType,
    destinationNumber: normalized,
    destinationName: destinationName.trim(),
  });
}

export function WithdrawSheet({
  open,
  onClose,
  maxAmount,
  onSuccess,
  taxExempt = false,
}: Props) {
  const [amount, setAmount] = useState("200");
  const [destinationType, setDestinationType] = useState<WithdrawMethod>("gcash");
  const [destinationNumber, setDestinationNumber] = useState("");
  const [destinationName, setDestinationName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [saveDetails, setSaveDetails] = useState(false);
  const [loadedSaved, setLoadedSaved] = useState(false);
  const [gotymeBlocked09, setGotymeBlocked09] = useState(false);

  const isGotyme = destinationType === "gotyme";
  const grossPreview = Number(amount);
  const feePreview =
    Number.isFinite(grossPreview) && grossPreview > 0
      ? computeWithdrawalTaxAndNet(grossPreview, { taxExempt }).tax
      : taxExempt
        ? 0
        : WITHDRAWAL_FEE_PHP;
  const netPreview =
    Number.isFinite(grossPreview) && grossPreview > 0
      ? computeWithdrawalTaxAndNet(grossPreview, { taxExempt }).net
      : null;

  useEffect(() => {
    if (!open) return;
    const saved = getSavedWithdrawDestination();
    if (saved) {
      setDestinationType(saved.destinationType);
      setDestinationNumber(
        saved.destinationType === "gotyme"
          ? filterGotymeAccountDigits(saved.destinationNumber)
          : filterPhMobileDigits(saved.destinationNumber),
      );
      setDestinationName(filterPayerNameLetters(saved.destinationName));
      setSaveDetails(true);
      setLoadedSaved(true);
    } else {
      setLoadedSaved(false);
    }
  }, [open]);

  useEffect(() => {
    if (!open || !saveDetails) return;
    tryPersistSaved(
      true,
      destinationType,
      destinationNumber,
      destinationName,
    );
  }, [open, saveDetails, destinationType, destinationNumber, destinationName]);

  function changeDestinationType(next: WithdrawMethod) {
    const wasGotyme = destinationType === "gotyme";
    setDestinationType(next);
    setGotymeBlocked09(false);
    if (wasGotyme !== (next === "gotyme")) {
      setDestinationNumber("");
    }
  }

  function changeDestinationNumber(raw: string) {
    if (isGotyme) {
      const digits = raw.replace(/\D/g, "");
      setGotymeBlocked09(digits.startsWith("09"));
      setDestinationNumber(filterGotymeAccountDigits(raw));
      return;
    }
    setGotymeBlocked09(false);
    setDestinationNumber(filterPhMobileDigits(raw));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const destNumber = normalizeDestinationNumber(
      destinationType,
      destinationNumber,
    );
    if (!destNumber) {
      setError(
        isGotyme
          ? `Enter a valid GoTyme account number (${GOTYME_ACCOUNT_MIN_DIGITS} digits). ${GOTYME_ACCOUNT_RULE_MESSAGE}.`
          : "Enter a valid mobile number: 11 digits starting with 09",
      );
      return;
    }
    const nameErr = validateGcashPayerName(destinationName);
    if (nameErr) {
      setError(nameErr);
      return;
    }

    setLoading(true);
    const res = await fetch("/api/wallet/withdraw", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        amount: Number(amount),
        destination_type: destinationType,
        destination_number: destNumber,
        destination_name: destinationName.trim(),
      }),
    });
    const json = (await res.json()) as { error?: string };
    setLoading(false);
    if (!res.ok) {
      setError(json.error ?? "Withdrawal failed");
      return;
    }
    tryPersistSaved(
      saveDetails,
      destinationType,
      destNumber,
      destinationName,
    );
    onSuccess();
    onClose();
    setSubmitted(true);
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
                <Banknote className="h-6 w-6" strokeWidth={2.25} />
              </span>
              <div className="min-w-0 pt-0.5">
                <h2 className={cn(sheetTitle, "text-xl")}>Withdraw</h2>
                <p className={cn(sheetHint, "mt-1")}>
                  Available{" "}
                  <span className={cn(sheetAccent, "tabular-nums")}>
                    ₱{maxAmount.toFixed(2)}
                  </span>
                  {" · "}
                  {taxExempt
                    ? "no fee"
                    : `₱${WITHDRAWAL_FEE_PHP} fee per request`}
                  {" · min ₱200"}
                </p>
              </div>
            </div>
          </div>

          <div>
            <label className={sheetLabel} htmlFor="withdraw-amount">
              Amount
            </label>
            <div className="flex overflow-hidden rounded-2xl border-2 border-indigo-200/90 bg-white shadow-sm focus-within:border-indigo-400 focus-within:ring-2 focus-within:ring-indigo-500/15">
              <div className="flex min-w-0 flex-1 items-center gap-1.5 px-3 py-2.5">
                <span className="text-lg font-bold text-indigo-600">₱</span>
                <input
                  id="withdraw-amount"
                  type="number"
                  min={200}
                  max={maxAmount}
                  required
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="min-w-0 flex-1 border-0 bg-transparent text-lg font-bold tabular-nums text-[var(--color-foreground)] outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                />
              </div>
            </div>
            {netPreview != null && netPreview > 0 ? (
              <p className={cn(sheetHint, "mt-1.5 tabular-nums")}>
                You receive{" "}
                <span className={cn(sheetAccent, "font-semibold")}>
                  ₱{netPreview.toFixed(2)}
                </span>
                {feePreview > 0 ? (
                  <>
                    {" "}
                    after ₱{feePreview.toFixed(2)} fee
                  </>
                ) : null}
              </p>
            ) : null}
          </div>

          <EwalletMethodDropdown
            value={destinationType}
            onChange={changeDestinationType}
          />

          <div>
            <label
              className={sheetLabel}
              htmlFor={isGotyme ? "withdraw-gotyme-account" : "withdraw-mobile"}
            >
              {isGotyme ? "GoTyme account number" : "Mobile number"}
            </label>
            <div className="relative">
              {isGotyme ? (
                <Landmark
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                  strokeWidth={2}
                />
              ) : (
                <Smartphone
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                  strokeWidth={2}
                />
              )}
              <input
                id={isGotyme ? "withdraw-gotyme-account" : "withdraw-mobile"}
                key={isGotyme ? "gotyme" : "ewallet"}
                required
                type={isGotyme ? "text" : "tel"}
                inputMode="numeric"
                autoComplete={isGotyme ? "off" : "tel"}
                maxLength={isGotyme ? GOTYME_ACCOUNT_MAX_DIGITS : 11}
                pattern={
                  isGotyme
                    ? `(?!09)[0-9]{${GOTYME_ACCOUNT_MIN_DIGITS},${GOTYME_ACCOUNT_MAX_DIGITS}}`
                    : "09[0-9]{9}"
                }
                title={
                  isGotyme
                    ? GOTYME_ACCOUNT_RULE_MESSAGE
                    : "11-digit mobile number starting with 09"
                }
                placeholder={
                  isGotyme
                    ? "12-digit GoTyme account number"
                    : "09XXXXXXXXX"
                }
                aria-describedby={isGotyme ? "gotyme-number-hint" : undefined}
                value={destinationNumber}
                onChange={(e) => changeDestinationNumber(e.target.value)}
                className={cn(
                  "w-full rounded-2xl border bg-[var(--color-muted)]/50 py-3 pl-10 pr-3 text-[var(--color-foreground)] outline-none transition placeholder:text-slate-400 focus:ring-2 focus:ring-indigo-500/20",
                  gotymeBlocked09 && isGotyme
                    ? "border-rose-400 focus:border-rose-400"
                    : "border-[var(--color-border)] focus:border-indigo-400",
                )}
              />
            </div>
            {isGotyme ? (
              <p
                id="gotyme-number-hint"
                className={cn(
                  "mt-1.5 text-xs leading-snug",
                  gotymeBlocked09
                    ? "text-rose-600"
                    : "text-amber-700",
                )}
              >
                {gotymeBlocked09
                  ? "That looks like a mobile number. GoTyme account numbers do not start with 09."
                  : "Enter your 12-digit GoTyme Bank account number from the app — not a phone number."}
              </p>
            ) : null}
          </div>

          <div>
            <label className={sheetLabel} htmlFor="withdraw-name">
              Account name
            </label>
            <div className="relative">
              <UserRound
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                strokeWidth={2}
              />
              <input
                id="withdraw-name"
                required
                autoComplete="name"
                placeholder="Letters only, as on your account"
                value={destinationName}
                onChange={(e) =>
                  setDestinationName(filterPayerNameLetters(e.target.value))
                }
                className="w-full rounded-2xl border border-[var(--color-border)] bg-[var(--color-muted)]/50 py-3 pl-10 pr-3 text-[var(--color-foreground)] outline-none transition placeholder:text-slate-400 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
          </div>

          <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-slate-100 bg-slate-50/80 px-3.5 py-3 text-left transition has-[:checked]:border-indigo-200 has-[:checked]:bg-indigo-50/60">
            <input
              type="checkbox"
              checked={saveDetails}
              onChange={(e) => {
                const checked = e.target.checked;
                setSaveDetails(checked);
                tryPersistSaved(
                  checked,
                  destinationType,
                  destinationNumber,
                  destinationName,
                );
              }}
              className="mt-0.5 size-4 shrink-0 rounded border-slate-300 accent-indigo-600"
            />
            <span className={sheetCheckboxLabel}>
              <span className="flex items-center gap-1.5">
                <Bookmark className="h-3.5 w-3.5 text-indigo-500" strokeWidth={2.25} />
                Save payment details
              </span>
              <span className={sheetCheckboxSub}>
                {loadedSaved && saveDetails
                  ? "Saved on this device — we’ll pre-fill next time you withdraw."
                  : "Stored on this device only (not our servers)."}
              </span>
            </span>
          </label>

          <button
            type="submit"
            disabled={loading}
            className={cn(sheetSubmit, "py-3.5 text-base")}
          >
            {loading ? "Submitting…" : "Request withdrawal"}
          </button>
        </form>
      </SlideSheet>
      <AlertDialog
        open={error != null}
        onClose={() => setError(null)}
        title="Withdrawal failed"
        message={error}
      />
      <AlertDialog
        open={submitted}
        onClose={() => setSubmitted(false)}
        tone="success"
        title="Withdrawal requested"
        message="Your request was submitted. We'll notify you once it's processed."
      />
    </>
  );
}