import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  backfillDestinationPasswordFromLegacy,
  isLikelyMissingPasswordHashError,
} from "@/lib/auth/legacy-password-backfill";
import { isTurnstileConfigured, verifyTurnstileToken } from "@/lib/turnstile";
import { clientErrorMessage } from "@/lib/security/api-error";
import { clampText, normalizeEmailInput } from "@/lib/security/input";

export async function POST(request: Request) {
  const body = (await request.json()) as {
    email?: string;
    password?: string;
    turnstileToken?: string;
  };

  const email = normalizeEmailInput(body.email);
  const password = clampText(body.password, 128);
  if (!email || !password) {
    return NextResponse.json(
      { error: "Email and password are required." },
      { status: 400 },
    );
  }

  if (isTurnstileConfigured()) {
    const token = body.turnstileToken?.trim();
    if (!token) {
      return NextResponse.json(
        { error: "Complete the security check before signing in." },
        { status: 400 },
      );
    }
    const ip =
      request.headers.get("cf-connecting-ip") ??
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
    const check = await verifyTurnstileToken(token, ip);
    if (!check.ok) {
      return NextResponse.json({ error: check.error }, { status: 403 });
    }
  }

  const supabase = await createClient();
  let { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error && isLikelyMissingPasswordHashError(error.message)) {
    const backfill = await backfillDestinationPasswordFromLegacy(email, password);
    if (backfill.ok) {
      ({ error } = await supabase.auth.signInWithPassword({ email, password }));
    } else if (backfill.reason === "not_configured") {
      return NextResponse.json(
        {
          error:
            "Server auth migration is not configured. Add SUPABASE_SERVICE_ROLE_KEY (Project Settings → API) or SUPABASE_DB_PASSWORD (database password) to .env.local, then restart the dev server.",
        },
        { status: 503 },
      );
    } else if (backfill.reason === "legacy_mismatch") {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 },
      );
    } else if (backfill.reason === "backfill_failed") {
      return NextResponse.json(
        {
          error:
            "Could not sync your password to the new database. Check SUPABASE_SERVICE_ROLE_KEY or SUPABASE_DB_PASSWORD in .env.local.",
        },
        { status: 503 },
      );
    }
  }

  if (error) {
    const status = isLikelyMissingPasswordHashError(error.message) ? 503 : 401;
    const fallback =
      status === 401
        ? "Invalid email or password."
        : "Sign-in is temporarily unavailable. Please try again later.";
    console.error("[auth/login]", error.message);
    return NextResponse.json(
      {
        error: clientErrorMessage(error.message, fallback),
      },
      { status },
    );
  }

  return NextResponse.json({ ok: true });
}
