"use client";

import { useEffect, useState } from "react";
import { ArrowLeftRight } from "lucide-react";
import { SlideSheet } from "@/components/member/SlideSheet";
import {
  sheetError,
  sheetForm,
  sheetGhostBtn,
  sheetIconWrap,
  sheetInfo,
  sheetInput,
  sheetLabel,
  sheetSubmit,
  sheetTitle,
} from "@/components/member/sheet-ui";
import { formatPhp } from "@/lib/format";
import type { WalletTransferDirection } from "@/lib/wallet-transfer";

type Props = {
  open: boolean;
  onClose: () => void;
  direction: WalletTransferDirection;
  depositBalance: number;
  withdrawalBalance: number;
  onSuccess: () => void;
};

export function TransferSheet({
  open,
  onClose,
  direction,
  depositBalance,
  withdrawalBalance,
  onSuccess,
}: Props) {
  const fromDeposit = direction === "deposit_to_withdrawal";
  const fromBalance = fromDeposit ? depositBalance : withdrawalBalance;
  const toLabel = fromDeposit ? "withdrawal" : "deposit";
  const fromLabel = fromDeposit ? "deposit" : "withdrawal";

  const [amount, setAmount] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) return;
    setAmount("");
    setError(null);
  }, [open, direction]);

  function setMax() {
    setAmount(String(Math.floor(fromBalance * 100) / 100));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const value = Number(amount);
    if (!Number.isFinite(value) || value <= 0) {
      setError("Enter a valid amount");
      return;
    }
    if (value > fromBalance + 0.001) {
      setError("Amount exceeds your available balance");
      return;
    }

    setLoading(true);
    const res = await fetch("/api/wallet/transfer", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ direction, amount: value }),
    });
    const json = (await res.json()) as { error?: string };
    setLoading(false);
    if (!res.ok) {
      setError(json.error ?? "Transfer failed");
      return;
    }
    onSuccess();
    onClose();
  }

  return (
    <SlideSheet open={open} onClose={onClose}>
      <form onSubmit={submit} className={sheetForm}>
        <div className="flex items-center gap-3">
          <span className={sheetIconWrap}>
            <ArrowLeftRight className="h-5 w-5" strokeWidth={2.25} />
          </span>
          <div>
            <h2 className={sheetTitle}>Move balance</h2>
            <p className="text-xs text-[var(--color-muted-foreground)]">
              From {fromLabel} → {toLabel} wallet
            </p>
          </div>
        </div>

        <p className={sheetInfo}>
          Available in {fromLabel}: <span className="font-bold">{formatPhp(fromBalance)}</span>
        </p>

        <label className="block">
          <span className={sheetLabel}>Amount (₱)</span>
          <div className="mt-1 flex gap-2">
            <input
              type="number"
              min={1}
              step="0.01"
              inputMode="decimal"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className={sheetInput}
              placeholder="0.00"
            />
            <button type="button" onClick={setMax} className={sheetGhostBtn}>
              Max
            </button>
          </div>
        </label>

        {error ? (
          <p className={sheetError} role="alert">
            {error}
          </p>
        ) : null}

        <button
          type="submit"
          disabled={loading || fromBalance <= 0}
          className={sheetSubmit}
        >
          {loading ? "Moving…" : "Confirm transfer"}
        </button>
      </form>
    </SlideSheet>
  );
}