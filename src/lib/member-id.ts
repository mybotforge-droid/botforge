/** Legacy display prefix for migrated `TVP…` stored codes. */
export const MEMBER_CODE_PREFIX = "MAG";

const LEGACY_MAG_RE = /^MAG\d{6}$/;

/** Public member / invite code for display (copy, team lists, HQ). */
export function formatMemberId(code: string | null | undefined): string {
  if (!code) return "—";
  const trimmed = code.trim();
  if (!trimmed) return "—";
  const upper = trimmed.toUpperCase();
  if (upper.startsWith("TVP")) {
    return `${MEMBER_CODE_PREFIX}${upper.slice(3)}`;
  }
  if (LEGACY_MAG_RE.test(upper)) {
    return upper;
  }
  return upper;
}

/** Search helper: strip known prefixes so DB `member_code` ilike still matches. */
export function stripMemberCodePrefix(term: string): string {
  return term.replace(/^(mag|tvp)/i, "");
}