import { createClient } from "@supabase/supabase-js";
import { setAuthPasswordViaDatabase } from "@/lib/auth/set-auth-password-db";

const LEGACY_SCHEMA_ERROR = /database error querying schema/i;

function legacySourceConfig() {
  const url =
    process.env.SUPABASE_SOURCE_URL?.trim() ||
    process.env.LEGACY_SUPABASE_URL?.trim();
  const key =
    process.env.SUPABASE_SOURCE_SERVICE_ROLE_KEY?.trim() ||
    process.env.LEGACY_SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !key) return null;
  return { url, key };
}

function destAdminConfig() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !key) return null;
  return { url, key };
}

/** Migrated users may have no password hash on the new project until backfilled. */
export function isLikelyMissingPasswordHashError(message: string): boolean {
  return LEGACY_SCHEMA_ERROR.test(message);
}

/**
 * Validates credentials against the legacy Supabase project, then copies the
 * password hash onto the destination user via Admin API (same user UUID).
 */
export async function backfillDestinationPasswordFromLegacy(
  email: string,
  password: string,
): Promise<{ ok: true } | { ok: false; reason: "legacy_mismatch" | "not_configured" | "backfill_failed" }> {
  const legacy = legacySourceConfig();
  if (!legacy) {
    return { ok: false, reason: "not_configured" };
  }

  const legacyClient = createClient(legacy.url, legacy.key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: legacySession, error: legacyError } =
    await legacyClient.auth.signInWithPassword({ email, password });

  if (legacyError || !legacySession.user?.id) {
    return { ok: false, reason: "legacy_mismatch" };
  }

  const userId = legacySession.user.id;
  const admin = destAdminConfig();

  if (admin) {
    const destAdmin = createClient(admin.url, admin.key, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { error: updateError } = await destAdmin.auth.admin.updateUserById(userId, {
      password,
    });
    if (!updateError) {
      return { ok: true };
    }
    console.error("[auth] admin backfill failed:", updateError.message);
  }

  const viaDb = await setAuthPasswordViaDatabase(userId, password);
  if (viaDb) {
    return { ok: true };
  }

  if (!admin) {
    return { ok: false, reason: "not_configured" };
  }
  return { ok: false, reason: "backfill_failed" };
}