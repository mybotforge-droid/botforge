/** One-time read from a legacy localStorage key, then optional migrate to the new key. */
export function readStorageWithLegacyFallback(
  newKey: string,
  legacyKey: string,
): string | null {
  return readStorageWithLegacyChain(newKey, legacyKey);
}

/** Try `newKey`, then each legacy key in order; migrate first hit to `newKey`. */
export function readStorageWithLegacyChain(
  newKey: string,
  ...legacyKeys: string[]
): string | null {
  if (typeof window === "undefined") return null;
  try {
    const current = window.localStorage.getItem(newKey);
    if (current != null) return current;
    for (const legacyKey of legacyKeys) {
      const legacy = window.localStorage.getItem(legacyKey);
      if (legacy == null) continue;
      window.localStorage.setItem(newKey, legacy);
      window.localStorage.removeItem(legacyKey);
      return legacy;
    }
    return null;
  } catch {
    return null;
  }
}
