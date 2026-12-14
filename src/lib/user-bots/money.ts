import { formatPhp as formatPhpBase } from "@/lib/format";

export function toCents(amount: number): number {
  return Math.round(amount * 100);
}

export function fromCents(cents: number): number {
  return cents / 100;
}

export function estimated90DaysCents(dailyCents: number): number {
  return dailyCents * 90;
}

export function estimated90DaysFromDaily(dailyPhp: number): number {
  return dailyPhp * 90;
}

export { formatPhpBase as formatPhp };