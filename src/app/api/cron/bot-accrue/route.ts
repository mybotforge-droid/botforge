import { NextResponse } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  isPastAccrualTime,
  isVercelCronRequest,
  manilaAccrualDateForScheduledRun,
  manilaDateString,
} from "@/lib/bot-accrual";

export const maxDuration = 300;

type CronStatus =
  | "accrued"
  | "skipped_before_time"
  | "error";

type AccrueBatchResult = {
  ok?: boolean;
  accrual_date?: string;
  accrued?: number;
  skipped?: number;
  errors?: { bot_id?: string; message?: string }[];
};

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function parseAccrualDateParam(request: Request): string | null {
  const raw = new URL(request.url).searchParams.get("accrual_date")?.trim();
  if (!raw || !DATE_RE.test(raw)) return null;
  const parsed = new Date(`${raw}T12:00:00+08:00`);
  if (Number.isNaN(parsed.getTime())) return null;
  return raw;
}

function isAuthorized(request: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const auth = request.headers.get("authorization");
  return auth === `Bearer ${secret}`;
}

async function logCronRun(
  admin: SupabaseClient,
  manilaDate: string,
  status: CronStatus,
  accruedCount: number,
  detail: Record<string, unknown>,
) {
  const { error } = await admin.from("bot_accrual_cron_runs").insert({
    manila_date: manilaDate,
    status,
    accrued_count: accruedCount,
    detail,
  });
  if (error) {
    console.error("bot_accrual_cron_runs insert failed:", error.message);
  }
}

/**
 * Daily bot earnings at 11:59 PM Asia/Manila (Vercel Cron `59 15 * * *` UTC; uses GET).
 * Authorization: Bearer $CRON_SECRET (set in Vercel env; sent automatically on cron).
 * Optional: ?accrual_date=YYYY-MM-DD (backfill; bypasses time guard)
 */
export async function POST(request: Request) {
  const overrideDate = parseAccrualDateParam(request);
  const vercelCron = isVercelCronRequest(request);
  const today =
    overrideDate ??
    (vercelCron
      ? manilaAccrualDateForScheduledRun()
      : manilaDateString());

  let admin: SupabaseClient;
  try {
    admin = createAdminClient();
  } catch {
    console.error("[cron/bot-accrue] Supabase admin env is not configured");
    return NextResponse.json(
      { error: "Accrual service is not configured" },
      { status: 503 },
    );
  }

  if (!isAuthorized(request)) {
    await logCronRun(admin, today, "error", 0, {
      reason: "unauthorized",
      http_status: 401,
    });
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!overrideDate && !vercelCron && !isPastAccrualTime()) {
    await logCronRun(admin, today, "skipped_before_time", 0, {
      reason: "before 11:59 PM Asia/Manila",
    });
    return NextResponse.json({
      ok: true,
      skipped: true,
      reason: "before 11:59 PM Asia/Manila",
    });
  }

  console.info("[cron/bot-accrue]", {
    vercelCron,
    accrualDate: today,
    host: request.headers.get("host"),
    override: overrideDate ?? null,
  });

  const { data: batchRaw, error: batchErr } = await admin.rpc(
    "accrue_all_user_bots",
    { p_accrual_date: today },
  );

  if (batchErr) {
    await logCronRun(admin, today, "error", 0, { message: batchErr.message });
    return NextResponse.json(
      { error: "Accrual failed", detail: batchErr.message },
      { status: 500 },
    );
  }

  const batch = (batchRaw ?? {}) as AccrueBatchResult;
  const accrued = Number(batch.accrued ?? 0);
  const errors = batch.errors ?? [];

  const detail: Record<string, unknown> = {
    skipped: batch.skipped,
    batch: true,
  };
  if (errors.length > 0) {
    detail.errors = errors;
  }
  if (overrideDate) {
    detail.accrual_date_override = overrideDate;
  }

  await logCronRun(admin, today, "accrued", accrued, detail);

  return NextResponse.json({
    ok: true,
    date: today,
    accrued,
    skipped: batch.skipped,
    errors: errors.length > 0 ? errors : undefined,
  });
}

export async function GET(request: Request) {
  return POST(request);
}