/**
 * Daily bot earnings accrual (Asia/Manila).
 * Vercel Cron: `59 15 * * *` UTC = 11:59 PM Manila.
 * Manual runs before that window skip unless accrual_date is overridden.
 */

export const WORK_TZ = "Asia/Manila";
/** 11:59 PM Manila (member-facing copy uses 12-hour “11:59 PM”). */
export const ACCRUAL_HOUR = 23;
export const ACCRUAL_MINUTE = 59;
/** Vercel cron often fires just after midnight Manila; credit prior calendar day until this hour. */
export const VERCEL_CRON_EARLY_MORNING_HOUR_LIMIT = 4;

export type ResolveAccrualResult =
  | { action: "run"; accrualDate: string; resolvedVia: string }
  | { action: "skip"; logDate: string; reason: string };

export function getManilaClock(date = new Date()) {
  const dtf = new Intl.DateTimeFormat("en-GB", {
    timeZone: WORK_TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
  const parts = Object.fromEntries(
    dtf
      .formatToParts(date)
      .filter((p) => p.type !== "literal")
      .map((p) => [p.type, p.value]),
  ) as Record<string, string>;

  const hour = Number(parts.hour);
  const minute = Number(parts.minute);
  const dateStr = `${parts.year}-${parts.month}-${parts.day}`;

  return { hour, minute, dateStr };
}

export function manilaDateString(date = new Date()): string {
  return getManilaClock(date).dateStr;
}

/** Subtract calendar days in Asia/Manila (stable noon anchor). */
export function manilaDateMinusDays(date: Date, days: number): string {
  const dateStr = manilaDateString(date);
  const anchor = new Date(`${dateStr}T12:00:00+08:00`);
  anchor.setUTCDate(anchor.getUTCDate() - days);
  return manilaDateString(anchor);
}

export function resolveAccrualDateForRun(opts: {
  now?: Date;
  vercelCron: boolean;
  /** Bearer CRON_SECRET — nightly job may omit x-vercel-cron but still authorize. */
  cronAuthorized: boolean;
  override: string | null;
}): ResolveAccrualResult {
  const now = opts.now ?? new Date();
  if (opts.override) {
    return {
      action: "run",
      accrualDate: opts.override,
      resolvedVia: "override",
    };
  }
  const clock = getManilaClock(now);
  if (isPastAccrualTime(now)) {
    return {
      action: "run",
      accrualDate: clock.dateStr,
      resolvedVia: "past_accrual_time",
    };
  }
  const scheduledNightly =
    (opts.vercelCron || opts.cronAuthorized) &&
    clock.hour < VERCEL_CRON_EARLY_MORNING_HOUR_LIMIT;
  if (scheduledNightly) {
    return {
      action: "run",
      accrualDate: manilaDateMinusDays(now, 1),
      resolvedVia: opts.vercelCron
        ? "vercel_cron_prior_day"
        : "cron_secret_prior_day",
    };
  }
  return {
    action: "skip",
    logDate: clock.dateStr,
    reason: "before 11:59 PM Asia/Manila",
  };
}

export function isPastAccrualTime(date = new Date()): boolean {
  const { hour, minute } = getManilaClock(date);
  if (hour > ACCRUAL_HOUR) return true;
  if (hour === ACCRUAL_HOUR && minute >= ACCRUAL_MINUTE) return true;
  return false;
}

export function isVercelCronRequest(request: Request): boolean {
  return request.headers.get("x-vercel-cron") === "1";
}