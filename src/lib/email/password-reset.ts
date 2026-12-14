import { createAdminClient, publicAppOrigin } from "@/lib/supabase/admin";
import { sendMemberEmail } from "@/lib/email/send-member";
import {
  passwordResetEmailHtml,
  passwordResetEmailText,
} from "@/lib/email/templates/password-reset";
import { BRAND } from "@/lib/branding";

/** Allowed redirect for Supabase generateLink (must match Auth redirect allow list). */
export function passwordResetRedirectUrl(): string {
  return `${publicAppOrigin()}/reset-password`;
}

/** Member-facing link in email — BOTFORGE reset page, not supabase.co. */
export function memberPasswordResetLink(hashedToken: string): string {
  const q = new URLSearchParams({
    token_hash: hashedToken,
    type: "recovery",
  });
  return `${publicAppOrigin()}/reset-password?${q.toString()}`;
}

function logoUrlForEmail(): string {
  const origin = publicAppOrigin();
  return `${origin}/logo/Botforge%20App%20Logo.png`;
}

function isBenignAuthLookupError(message: string): boolean {
  const m = message.toLowerCase();
  return (
    m.includes("not found") ||
    m.includes("user not found") ||
    m.includes("no user") ||
    m.includes("invalid")
  );
}

/**
 * Password reset link via Supabase Admin generateLink + Resend (not Supabase SMTP).
 * Returns sent:false when the email is not registered (no leak on public forgot flow).
 */
export async function sendPasswordResetEmail(
  email: string,
): Promise<{ sent: boolean }> {
  const normalized = email.trim().toLowerCase();
  const admin = createAdminClient();
  const redirectTo = passwordResetRedirectUrl();

  const { data, error } = await admin.auth.admin.generateLink({
    type: "recovery",
    email: normalized,
    options: { redirectTo },
  });

  if (error) {
    if (isBenignAuthLookupError(error.message)) {
      return { sent: false };
    }
    throw new Error(error.message);
  }

  const hashedToken = data.properties?.hashed_token;
  if (!hashedToken) {
    throw new Error("Could not create reset link");
  }
  const resetUrl = memberPasswordResetLink(hashedToken);

  const html = passwordResetEmailHtml({
    resetUrl,
    logoAbsoluteUrl: logoUrlForEmail(),
  });

  await sendMemberEmail({
    to: normalized,
    subject: `Reset your ${BRAND.name} password`,
    html,
    text: passwordResetEmailText({ resetUrl }),
  });

  return { sent: true };
}