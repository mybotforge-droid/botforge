/**
 * Daily bot earnings accrual (Asia/Manila).
 * Vercel Cron: `59 15 * * *` UTC = 11:59 PM Manila.
 * Manual runs before that window skip unless accrual_date is overridden.
 */

export const WORK_TZ = "Asia/Manila";
/** 11:59 PM Manila (member-facing copy uses 12-hour “11:59 PM”). */
export const ACCRUAL_HOUR = 23;
export const ACCRUAL_MINUTE = 59;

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

export function isPastAccrualTime(date = new Date()): boolean {
  const { hour, minute } = getManilaClock(date);
  if (hour > ACCRUAL_HOUR) return true;
  if (hour === ACCRUAL_HOUR && minute >= ACCRUAL_MINUTE) return true;
  return false;
}

/** Late cron into the next Manila minute: still accrue for the prior calendar day. */
export function manilaAccrualDateForScheduledRun(date = new Date()): string {
  const { hour, minute, dateStr } = getManilaClock(date);
  if (hour === 0 && minute <= 15) {
    const start = new Date(`${dateStr}T00:00:00+08:00`);
    start.setTime(start.getTime() - 24 * 60 * 60 * 1000);
    return manilaDateString(start);
  }
  return dateStr;
}

export function isVercelCronRequest(request: Request): boolean {
  return request.headers.get("x-vercel-cron") === "1";
}