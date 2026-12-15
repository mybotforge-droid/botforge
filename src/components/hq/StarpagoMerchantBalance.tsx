"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ExternalLink, Info, RefreshCw } from "lucide-react";
import { php } from "@/lib/hq/format";

type CollectionOverview = {
  day: string;
  collectionAmount: number;
  collectionCount: number;
  paymentRate: number;
  ordersCreatedToday: number;
};

type OverviewPayload = {
  configured: boolean;
  reachable?: boolean;
  currency?: string;
  payin_value?: number;
  payout_value?: number;
  disable_value?: number;
  http_status?: number;
  cf_ray?: string | null;
  error?: string;
  collections?: CollectionOverview;
};

export function StarpagoMerchantBalance() {
  const [data, setData] = useState<OverviewPayload | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/hq/starpago/overview", { cache: "no-store" });
      if (res.ok) {
        setData((await res.json()) as OverviewPayload);
      } else {
        setData({ configured: true, reachable: false, error: "Request failed" });
      }
    } catch {
      setData({ configured: true, reachable: false, error: "Request failed" });
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const configured = data?.configured !== false;
  const apiUnreachable = configured && data?.reachable === false && !loading;
  const collections = data?.collections;
  const payin = Number(data?.payin_value ?? 0);
  const payout = Number(data?.payout_value ?? 0);
  const frozen = Number(data?.disable_value ?? 0);
  const rate = collections?.paymentRate ?? 0;

  return (
    <div className="mb-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <Link
          href="https://ph.merchant.starpago.com/"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-xs font-medium text-sky-300 hover:text-sky-200"
        >
          StarPago merchant dashboard
          <ExternalLink className="h-3 w-3" />
        </Link>
        <button
          type="button"
          onClick={() => void load()}
          disabled={loading}
          className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-2.5 py-1 text-xs font-semibold text-slate-300 hover:bg-white/5 disabled:opacity-50"
        >
          <RefreshCw className={`h-3 w-3 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      {apiUnreachable ? (
        <div className="mb-3 rounded-2xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-xs text-amber-100">
          <p className="font-semibold text-amber-200">Payment API unreachable</p>
          <p className="mt-1 text-amber-100/90">
            {data?.error ??
              "Outbound calls may be blocked (often HTTP 403). Use StarPago relay or ask StarPago to allowlist your server IP."}
          </p>
          {(data?.http_status != null || data?.cf_ray) && (
            <p className="mt-2 font-mono text-[10px] text-amber-200/80">
              {data.http_status != null ? `HTTP ${data.http_status}` : null}
              {data.http_status != null && data.cf_ray ? " · " : null}
              {data.cf_ray ? `cf-ray ${data.cf_ray}` : null}
            </p>
          )}
        </div>
      ) : null}

      {!loading && !configured ? (
        <p className="mb-3 rounded-2xl border border-white/[0.07] bg-white/[0.02] px-4 py-3 text-sm text-slate-400">
          Set <code className="text-xs">STARPAGO_APP_ID</code> and{" "}
          <code className="text-xs">STARPAGO_APP_SECRET</code> to load merchant balances.
        </p>
      ) : null}

      {(loading || configured || collections) && (
        <section className="overflow-hidden rounded-2xl border border-white/[0.07] bg-gradient-to-b from-[#0d1b3d]/90 to-[#081229]/90 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]">
          <header className="border-b border-white/[0.06] px-4 py-3 sm:px-5">
            <h2 className="bg-gradient-to-r from-violet-300 via-sky-300 to-amber-300 bg-clip-text text-base font-bold tracking-tight text-transparent">
              Overview
            </h2>
          </header>

          <div className="grid divide-white/[0.06] sm:grid-cols-2 sm:divide-x">
            <div className="px-4 py-5 sm:px-5">
              <p className="text-xs font-medium text-slate-400">Available balance</p>
              <p className="mt-1 text-2xl font-bold tabular-nums text-white">
                {loading || !configured ? "—" : php(payin)}
              </p>
              <p className="mt-1 text-[11px] text-slate-500">Pay-in wallet · {data?.currency ?? "PHP"}</p>
            </div>
            <div className="px-4 py-5 sm:px-5">
              <p className="text-xs font-medium text-slate-400">Payout balance</p>
              <p className="mt-1 text-2xl font-bold tabular-nums text-white">
                {loading || !configured ? "—" : php(payout)}
              </p>
              {frozen > 0 ? (
                <p className="mt-1 text-[11px] text-amber-300/90">Frozen {php(frozen)}</p>
              ) : (
                <p className="mt-1 text-[11px] text-slate-500">For member withdrawals</p>
              )}
            </div>
          </div>

          <section className="grid border-t border-white/[0.06] sm:grid-cols-2">
            <div className="border-b border-white/[0.06] px-4 py-4 sm:border-b-0 sm:border-r sm:px-5">
              <div className="flex items-start justify-between gap-2">
                <p className="text-xs font-medium text-slate-400">Collection amount</p>
                <span title="Paid deposits today (Manila time)" className="text-slate-600">
                  <Info className="h-3.5 w-3.5" />
                </span>
              </div>
              <p className="mt-1 text-xl font-bold tabular-nums text-white">
                {loading ? "—" : php(collections?.collectionAmount ?? 0)}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Number of collections{" "}
                <span className="font-semibold text-slate-300 tabular-nums">
                  {loading ? "—" : (collections?.collectionCount ?? 0)}
                </span>
                {collections?.day ? (
                  <span className="text-slate-600"> · today ({collections.day})</span>
                ) : null}
              </p>
            </div>
            <div className="px-4 py-4 sm:px-5">
              <p className="text-xs font-medium text-slate-400">Payment rate</p>
              <p className="mt-1 text-xl font-bold tabular-nums text-white">{loading ? "—" : `${rate}%`}</p>
              <div
                className="mt-3 h-2 overflow-hidden rounded-full bg-white/10"
                role="progressbar"
                aria-valuenow={rate}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <div
                  className="h-full rounded-full bg-gradient-to-r from-sky-500 to-violet-500 transition-[width] duration-500"
                  style={{ width: loading ? "0%" : `${Math.min(100, rate)}%` }}
                />
              </div>
              <p className="mt-2 text-[11px] text-slate-500">
                Paid ÷ orders created today
                {!loading && collections ? (
                  <span className="text-slate-600">
                    {" "}
                    · {collections.ordersCreatedToday} order{collections.ordersCreatedToday === 1 ? "" : "s"}
                  </span>
                ) : null}
              </p>
            </div>
          </section>
        </section>
      )}
    </div>
  );
}