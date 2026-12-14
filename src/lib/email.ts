import { Resend } from "resend";
import { withdrawMethodLabel } from "@/lib/starpago";

function resendClient(): Resend | null {
  const key = process.env.RESEND_API_KEY?.trim();
  if (!key) return null;
  return new Resend(key);
}

function fromAddress(): string {
  return process.env.RESEND_FROM?.trim() || "BOTFORGE <onboarding@resend.dev>";
}

/** Withdrawal + top-up ops alerts (same inbox; member password reset uses send-member.ts). */
function opsNotifyTo(): string {
  return (
    process.env.WITHDRAWAL_NOTIFY_EMAIL?.trim() || "mybotforge@gmail.com"
  );
}

async function sendOpsNotifyEmail(opts: {
  subject: string;
  html: string;
}): Promise<void> {
  const resend = resendClient();
  if (!resend) {
    console.warn("[email] RESEND_API_KEY not set, skipping:", opts.subject);
    return;
  }
  try {
    const { error } = await resend.emails.send({
      from: fromAddress(),
      to: opsNotifyTo(),
      subject: opts.subject,
      html: opts.html,
    });
    if (error) {
      console.warn("[email] send failed:", opts.subject, error.message);
    }
  } catch (e) {
    console.warn(
      "[email] send failed:",
      opts.subject,
      e instanceof Error ? e.message : e,
    );
  }
}

export type WithdrawalAdminNotifyInput = {
  withdrawalId: string;
  memberEmail: string | null;
  gross: number;
  tax: number;
  net: number;
  destinationType: string;
  destinationNumber: string;
  destinationName: string;
  autoPayoutAttempted: boolean;
};

/** Notify ops when a member submits a withdrawal (Resend — only email type we send). */
export async function emailWithdrawalAdminNotify(
  input: WithdrawalAdminNotifyInput,
): Promise<void> {
  const destLabel = withdrawMethodLabel(input.destinationType);
  const member = input.memberEmail?.trim() || "(no email on account)";

  await sendOpsNotifyEmail({
    subject: `BOTFORGE — withdrawal request ₱${input.net.toFixed(2)} net`,
    html: `
      <p>A member submitted a withdrawal request.</p>
      <ul>
        <li><strong>Withdrawal ID:</strong> ${input.withdrawalId}</li>
        <li><strong>Member email:</strong> ${member}</li>
        <li><strong>Gross:</strong> ₱${input.gross.toFixed(2)}</li>
        <li><strong>Fee:</strong> ₱${input.tax.toFixed(2)}${input.tax === 0 ? " (exempt)" : " (per request)"}</li>
        <li><strong>Net payout:</strong> ₱${input.net.toFixed(2)}</li>
        <li><strong>Destination:</strong> ${destLabel} — ${input.destinationNumber} (${input.destinationName})</li>
        <li><strong>Auto payout:</strong> ${input.autoPayoutAttempted ? "attempted (≤ auto limit)" : "HQ review (above auto limit)"}</li>
      </ul>
    `,
  });
}

export type DepositAdminNotifyInput = {
  depositId: string;
  memberEmail: string | null;
  amount: number;
  feePhp: number | null;
  netPhp: number | null;
  payMethodLabel: string;
  payerName: string | null;
  payerMobile: string | null;
  targetBucket: string;
  merOrderNo: string | null;
};

/** Notify ops when a member top-up is paid and credited to their wallet. */
export async function emailDepositAdminNotify(
  input: DepositAdminNotifyInput,
): Promise<void> {
  const member = input.memberEmail?.trim() || "(no email on account)";
  const fee =
    input.feePhp != null && Number.isFinite(input.feePhp)
      ? `₱${input.feePhp.toFixed(2)}`
      : "—";
  const net =
    input.netPhp != null && Number.isFinite(input.netPhp)
      ? `₱${input.netPhp.toFixed(2)}`
      : "—";
  const payer =
    [input.payerName?.trim(), input.payerMobile?.trim()]
      .filter(Boolean)
      .join(" · ") || "—";

  await sendOpsNotifyEmail({
    subject: `BOTFORGE — top-up paid ₱${input.amount.toFixed(2)}`,
    html: `
      <p>A member top-up was paid and credited to their wallet.</p>
      <ul>
        <li><strong>Deposit ID:</strong> ${input.depositId}</li>
        <li><strong>Member email:</strong> ${member}</li>
        <li><strong>Amount credited:</strong> ₱${input.amount.toFixed(2)} (${input.targetBucket} wallet)</li>
        <li><strong>Provider fee:</strong> ${fee}</li>
        <li><strong>Net to platform:</strong> ${net}</li>
        <li><strong>Payment method:</strong> ${input.payMethodLabel}</li>
        <li><strong>Payer:</strong> ${payer}</li>
        <li><strong>Merchant order:</strong> ${input.merOrderNo?.trim() || "—"}</li>
      </ul>
    `,
  });
}

/** @deprecated Use emailDepositAdminNotify for ops; members are not emailed on deposit. */
export async function emailDepositPaid(_to: string, _amount: number) {}

/** @deprecated Resend is not used for plan notices. */
export async function emailPlanPurchased(_to: string, _planName: string) {}

/** @deprecated Use emailWithdrawalAdminNotify. */
export async function emailWithdrawalRequested(_to: string, _net: number) {}

/** @deprecated Resend is not used for member payout notices. */
export async function emailPayoutResult(
  _to: string,
  _success: boolean,
  _net: number,
) {}

/** @deprecated Resend is not used for agent application notices. */
export async function emailAgentDecision(_to: string, _approved: boolean) {}
