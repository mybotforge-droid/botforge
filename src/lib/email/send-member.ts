import { Resend } from "resend";

function resendClient(): Resend | null {
  const key = process.env.RESEND_API_KEY?.trim();
  if (!key) return null;
  return new Resend(key);
}

function fromAddress(): string {
  return process.env.RESEND_FROM?.trim() || "BOTFORGE <onboarding@resend.dev>";
}

/** Transactional email to a member (password reset, etc.). */
export async function sendMemberEmail(opts: {
  to: string;
  subject: string;
  html: string;
  text?: string;
}): Promise<void> {
  const resend = resendClient();
  if (!resend) {
    throw new Error("Email service is not configured");
  }

  const { error } = await resend.emails.send({
    from: fromAddress(),
    to: opts.to.trim(),
    subject: opts.subject,
    html: opts.html,
    text: opts.text,
  });

  if (error) {
    throw new Error(error.message);
  }
}