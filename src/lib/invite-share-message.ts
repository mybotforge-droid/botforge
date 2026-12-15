import { BRAND } from "@/lib/branding";
import { SIGNUP_BONUS_PHP } from "@/lib/plans";

/** Caption shared alongside the invite QR image (Messenger, FB post, etc.). */
export function buildInviteShareMessage(
  inviteUrl: string,
  referralCode?: string,
): string {
  const code = referralCode?.trim().toUpperCase();
  const lines = [
    `I'm already earning with ${BRAND.name} — come join my team.`,
    `Sign up through my link and get ₱${SIGNUP_BONUS_PHP} in your wallet to start.`,
    "",
    "Forge your bot, stack daily earnings, and cash out to GCash or Maya.",
    "",
    inviteUrl,
  ];
  if (code) lines.push(`Invite code: ${code}`);
  return lines.join("\n");
}

export function buildInviteOgDescription(referralCode: string | null): string {
  const code = referralCode?.trim();
  const bonus = `₱${SIGNUP_BONUS_PHP} sign-up bonus`;
  if (code) {
    return `You're invited to ${BRAND.name}. ${bonus} when you join with code ${code}. Forge bots, earn daily, and build your team — Philippines.`;
  }
  return `Join ${BRAND.name} — ${bonus}, forge AI bots, and grow your network. Withdraw to GCash or Maya.`;
}

export function buildInviteOgTitle(referralCode: string | null): string {
  if (referralCode?.trim()) {
    return `Join my ${BRAND.name} team · ₱${SIGNUP_BONUS_PHP} bonus`;
  }
  return `Join ${BRAND.name}`;
}