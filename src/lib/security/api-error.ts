/** Client-safe error text; log the real message server-side only. */
export function clientErrorMessage(
  detail: string,
  fallback: string,
): string {
  if (process.env.NODE_ENV === "development") return detail;
  return fallback;
}