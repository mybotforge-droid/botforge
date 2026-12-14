const MIN_LEN = 3;
const MAX_LEN = 40;

export function normalizeBotName(name: string): string {
  return name.trim().toLowerCase();
}

export function validateBotName(name: string): { ok: true } | { ok: false; code: string } {
  const trimmed = name.trim();
  if (trimmed.length < MIN_LEN) {
    return { ok: false, code: "name_too_short" };
  }
  if (trimmed.length > MAX_LEN) {
    return { ok: false, code: "name_too_long" };
  }
  return { ok: true };
}

export { MIN_LEN as BOT_NAME_MIN, MAX_LEN as BOT_NAME_MAX };