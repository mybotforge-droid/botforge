"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowDownToLine, Banknote, ExternalLink, Lock, RefreshCw, Wallet } from "lucide-react";
import { StatCard } from "@/components/hq/ui";
import { php } from "@/lib/hq/format";

type Balance = {
  configured: boolean;
  reachable?: boolean;
  currency?: string;
  payin_value?: number;
  payout_value?: number;
  disable_value?: number;
  http_status?: number;
  cf_ray?: string | null;
  error?: string;
};

export function StarpagoMerchantBalance() {
  const [balance, setBalance] = useState<Balance | null>(null);
  const [loading, setLoading] = useState(true);

  const loadBalance = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/hq/starpago/balance", { cache: "no-store" });
      if (res.ok) {
        setBalance((await res.json()) as Balance);
      } else {
        setBalance({ configured: true, reachable: false, error: "Request failed" });
      }
    } catch {
      setBalance({ configured: true, reachable: false, error: "Request failed" });
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadBalance();
  }, [loadBalance]);

  const configured = balance?.configured !== false;
  const apiUnreachable =
    configured && balance?.reachable === false && !loading;

  return (
    <div className="mb-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
          StarPago merchant wallet
        </p>
        <div className="flex items-center gap-2">
          <Link
            href="https://ph.merchant.starpago.com/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-xs font-medium text-sky-300 hover:text-sky-200"
          >
            Merchant dashboard
            <ExternalLink className="h-3 w-3" />
          </Link>
          <button
            type="button"
            onClick={() => void loadBalance()}
            disabled={loading}
            className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-2.5 py-1 text-xs font-semibold text-slate-300 hover:bg-white/5 disabled:opacity-50"
          >
            <RefreshCw className={`h-3 w-3 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>
      </div>

      {apiUnreachable ? (
        <div className="mb-3 rounded-2xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-xs text-amber-100">
          <p className="font-semibold text-amber-200">Payment API unreachable</p>
          <p className="mt-1 text-amber-100/90">
            {balance?.error ??
              "Outbound calls may be blocked (often HTTP 403). Use StarPago relay or ask StarPago to allowlist your server IP."}
          </p>
          {(balance?.http_status != null || balance?.cf_ray) && (
            <p className="mt-2 font-mono text-[10px] text-amber-200/80">
              {balance.http_status != null ? `HTTP ${balance.http_status}` : null}
              {balance.http_status != null && balance.cf_ray ? " · " : null}
              {balance.cf_ray ? `cf-ray ${balance.cf_ray}` : null}
            </p>
          )}
        </div>
      ) : null}

      {!loading && !configured ? (
        <p className="rounded-2xl border border-white/[0.07] bg-white/[0.02] px-4 py-3 text-sm text-slate-400">
          Set <code className="text-xs">STARPAGO_APP_ID</code> and{" "}
          <code className="text-xs">STARPAGO_APP_SECRET</code> to load merchant balances.
        </p>
      ) : configured ? (
        <div className="grid grid-cols-2 gap-3 xl:grid-cols-3">
          <StatCard
            label="Pay-in balance"
            value={loading ? "—" : php(Number(balance?.payin_value ?? 0))}
            hint={balance?.currency ?? "PHP"}
            icon={ArrowDownToLine}
            tone="emerald"
          />
          <StatCard
            label="Pay-out balance"
            value={loading ? "—" : php(Number(balance?.payout_value ?? 0))}
            icon={Banknote}
            tone="sky"
          />
          <StatCard
            label="Frozen"
            value={loading ? "—" : php(Number(balance?.disable_value ?? 0))}
            hint="Complaint / hold"
            icon={Lock}
            tone="amber"
          />
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 xl:grid-cols-3">
          <StatCard label="Pay-in balance" value="—" icon={Wallet} tone="emerald" />
          <StatCard label="Pay-out balance" value="—" icon={Banknote} tone="sky" />
          <StatCard label="Frozen" value="—" icon={Lock} tone="amber" />
        </div>
      )}
    </div>
  );
}