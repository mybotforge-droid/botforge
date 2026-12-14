"use client";

import { readStorageWithLegacyChain } from "@/lib/storage-key-migrate";

/** Saved payout details on this device only (localStorage). */
export type SavedWithdrawDestination = {
  destinationType: "gcash" | "maya" | "gotyme";
  destinationNumber: string;
  destinationName: string;
};

const KEY = "mintagent:withdraw-destination";
const LEGACY_KEYS = ["reelsmint:withdraw-destination", "tvpays:withdraw-destination"] as const;

function isSaved(value: unknown): value is SavedWithdrawDestination {
  if (!value || typeof value !== "object") return false;
  const v = value as SavedWithdrawDestination;
  return (
    (v.destinationType === "gcash" ||
      v.destinationType === "maya" ||
      v.destinationType === "gotyme") &&
    typeof v.destinationNumber === "string" &&
    typeof v.destinationName === "string"
  );
}

export function getSavedWithdrawDestination(): SavedWithdrawDestination | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = readStorageWithLegacyChain(KEY, ...LEGACY_KEYS);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return isSaved(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function saveWithdrawDestination(data: SavedWithdrawDestination): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    // private mode / quota
  }
}

export function clearSavedWithdrawDestination(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    // ignore
  }
}
