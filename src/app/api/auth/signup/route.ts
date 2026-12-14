import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  normalizeReferralCodeInput,
  referralCodeExists,
  signupReferralErrorMessage,
} from "@/lib/referral-signup";
import { ensureSignupBonus } from "@/lib/signup-bonus";
import { clampText, normalizeEmailInput } from "@/lib/security/input";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as {
    email?: string;
    password?: string;
    displayName?: string;
    referralCode?: string;
    city_municipality?: string;
    province?: string;
  };

  const email = normalizeEmailInput(body.email);
  const password = clampText(body.password, 128);
  const displayName = clampText(body.displayName, 80).trim();
  const code = normalizeReferralCodeInput(body.referralCode ?? "");
  const city = clampText(body.city_municipality, 120).trim();
  const province = clampText(body.province, 120).trim();

  if (!email || !password) {
    return NextResponse.json(
      { error: "Email and password are required." },
      { status: 400 },
    );
  }
  if (password.length < 6) {
    return NextResponse.json(
      { error: "Password must be at least 6 characters." },
      { status: 400 },
    );
  }
  if (!code) {
    return NextResponse.json(
      { error: "Enter your inviter's referral code to sign up." },
      { status: 400 },
    );
  }
  if (!city || !province) {
    return NextResponse.json(
      { error: "Please select a city or municipality from the list." },
      { status: 400 },
    );
  }

  if (!(await referralCodeExists(code))) {
    return NextResponse.json({ error: "Invalid referral code." }, { status: 400 });
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        display_name: displayName || undefined,
        referral_code: code,
        city_municipality: city,
        province,
      },
    },
  });

  if (error) {
    return NextResponse.json(
      { error: signupReferralErrorMessage(error.message) },
      { status: 400 },
    );
  }

  if (!data.session) {
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    if (signInError) {
      console.error("[auth/signup] sign-in after sign-up", signInError.message);
      return NextResponse.json(
        {
          error: signupReferralErrorMessage(signInError.message),
        },
        { status: 401 },
      );
    }
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (user) {
    await ensureSignupBonus(user.id);
  }

  return NextResponse.json({ ok: true });
}