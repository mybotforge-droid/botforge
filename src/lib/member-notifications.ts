import { createAdminClient } from "@/lib/supabase/admin";
import { daysRemainingUntil, formatDateManila, formatPhp } from "@/lib/format";
import { getMemberPackages } from "@/lib/member-packages";
import { SIGNUP_BONUS_PHP } from "@/lib/plans";
import { ensureSignupBonus } from "@/lib/signup-bonus";
import { applyWithdrawalListVisibility } from "@/lib/withdrawals";

export type MemberNotification = {
  id: string;
  title: string;
  body: string;
  href?: string;
  createdAt: string;
};

export async function getMemberNotifications(
  userId: string,
): Promise<MemberNotification[]> {
  const admin = createAdminClient();
  const now = Date.now();
  const items: MemberNotification[] = [];

  const { data: profile } = await admin
    .from("profiles")
    .select(
      "created_at, drama_access_ends_at, subscription_ends_at, trial_ends_at, plan_slug",
    )
    .eq("id", userId)
    .single();

  const packages = await getMemberPackages(userId);

  const createdAt = profile?.created_at
    ? new Date(profile.created_at).getTime()
    : 0;
  const isRecentMember = createdAt > 0 && now - createdAt < 30 * 86_400_000;

  if (isRecentMember) {
    await ensureSignupBonus(userId);
  }

  const { data: signupBonusRow } = await admin
    .from("wallet_ledger")
    .select("created_at")
    .eq("user_id", userId)
    .eq("entry_type", "signup_bonus")
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (isRecentMember) {
    items.push({
      id: `welcome-${userId}`,
      title: "Welcome to BOTFORGE",
      body: "Your account is ready. Forge bots, grow your team, and manage your wallet from the app.",
      href: "/home",
      createdAt: profile?.created_at ?? new Date().toISOString(),
    });
    if (signupBonusRow) {
      items.push({
        id: `signup-bonus-${userId}`,
        title: "Sign-up bonus received",
        body: `${formatPhp(SIGNUP_BONUS_PHP)} was credited to your deposit wallet.`,
        href: "/wallet",
        createdAt: signupBonusRow.created_at,
      });
    }
  }

  if (profile?.drama_access_ends_at) {
    const days = daysRemainingUntil(profile.drama_access_ends_at);
    if (days >= 0 && days <= 7) {
      items.push({
        id: `drama-access-${profile.drama_access_ends_at.slice(0, 10)}`,
        title:
          days === 0
            ? "Video access ends today"
            : `Video access ends in ${days} day${days === 1 ? "" : "s"}`,
        body: `Renew or extend before ${formatDateManila(profile.drama_access_ends_at)}.`,
        href: "/renew",
        createdAt: profile.drama_access_ends_at,
      });
    }
  }

  if (
    profile?.subscription_ends_at &&
    profile.plan_slug &&
    profile.plan_slug !== "trial"
  ) {
    const days = daysRemainingUntil(profile.subscription_ends_at);
    if (days >= 0 && days <= 14) {
      items.push({
        id: `subscription-${profile.subscription_ends_at.slice(0, 10)}`,
        title:
          days === 0
            ? "Membership ends today"
            : `Membership ends in ${days} day${days === 1 ? "" : "s"}`,
        body: `Your plan stays active until ${formatDateManila(profile.subscription_ends_at)}. Browse upgrades anytime.`,
        href: "/subscriptions",
        createdAt: profile.subscription_ends_at,
      });
    }
  }

  if (profile?.trial_ends_at && !packages.activePlanSlug) {
    const trialMs = new Date(profile.trial_ends_at).getTime();
    if (trialMs > now && trialMs - now <= 3 * 86_400_000) {
      const days = daysRemainingUntil(profile.trial_ends_at);
      items.push({
        id: `trial-${profile.trial_ends_at.slice(0, 10)}`,
        title:
          days === 0
            ? "Free trial ends today"
            : `Free trial ends in ${days} day${days === 1 ? "" : "s"}`,
        body: "Upgrade to keep earning and unlock full episode limits.",
        href: "/subscriptions",
        createdAt: profile.trial_ends_at,
      });
    }
  }

  const since = new Date(now - 14 * 86_400_000).toISOString();
  const { data: withdrawals } = await applyWithdrawalListVisibility(
    admin
      .from("withdrawals")
      .select("id, status, net_amount, requested_at, completed_at, failure_reason, refund_status")
      .eq("user_id", userId)
      .gte("requested_at", since)
      .order("requested_at", { ascending: false })
      .limit(8),
  );

  for (const row of withdrawals ?? []) {
    const at = row.completed_at ?? row.requested_at;
    if (row.status === "pending" || row.status === "processing") {
      items.push({
        id: `withdrawal-pending-${row.id}`,
        title: "Withdrawal pending",
        body: `${formatPhp(Number(row.net_amount))} is processing.`,
        href: "/wallet",
        createdAt: row.requested_at,
      });
    } else if (row.status === "completed") {
      items.push({
        id: `withdrawal-paid-${row.id}`,
        title: "Withdrawal sent",
        body: `${formatPhp(Number(row.net_amount))} was paid out.`,
        href: "/wallet",
        createdAt: at,
      });
    } else if (
      row.status === "failed" ||
      row.status === "rejected" ||
      row.status === "frozen"
    ) {
      const refundPending =
        row.status === "frozen" || row.refund_status !== "completed";
      items.push({
        id: `withdrawal-failed-${row.id}`,
        title: "Withdrawal failed",
        body: refundPending
          ? `${formatPhp(Number(row.net_amount))} — refund pending. Check Wallet for details.`
          : row.failure_reason?.trim() ||
            `${formatPhp(Number(row.net_amount))} could not be completed. Funds were returned to your balance.`,
        href: "/wallet",
        createdAt: at,
      });
    }
  }

  const refundSince = new Date(now - 30 * 86_400_000).toISOString();
  const { data: refunds } = await admin
    .from("wallet_ledger")
    .select("id, amount, reference_id, created_at")
    .eq("user_id", userId)
    .eq("entry_type", "plan_purchase_refund")
    .gte("created_at", refundSince)
    .order("created_at", { ascending: false })
    .limit(5);

  for (const row of refunds ?? []) {
    items.push({
      id: `refund-${row.id}`,
      title: "Plan purchase refund",
      body: `${formatPhp(Number(row.amount))} was returned to your deposit balance.`,
      href: "/wallet",
      createdAt: row.created_at,
    });
  }

  const { data: supportTickets } = await admin
    .from("support_tickets")
    .select("id, subject")
    .eq("user_id", userId);

  if (supportTickets?.length) {
    const ticketById = new Map(supportTickets.map((t) => [t.id, t.subject]));
    const ticketIds = supportTickets.map((t) => t.id);
    const { data: allMessages } = await admin
      .from("support_ticket_messages")
      .select("id, ticket_id, author_role, body, created_at")
      .in("ticket_id", ticketIds)
      .order("created_at", { ascending: false });

    const latestSupportByTicket = new Map<
      string,
      { id: string; body: string; created_at: string }
    >();
    const latestMemberAtByTicket = new Map<string, string>();

    for (const msg of allMessages ?? []) {
      if (msg.author_role === "support" && !latestSupportByTicket.has(msg.ticket_id)) {
        latestSupportByTicket.set(msg.ticket_id, {
          id: msg.id,
          body: msg.body,
          created_at: msg.created_at,
        });
      }
      if (msg.author_role === "member" && !latestMemberAtByTicket.has(msg.ticket_id)) {
        latestMemberAtByTicket.set(msg.ticket_id, msg.created_at);
      }
    }

    for (const [ticketId, supportMsg] of latestSupportByTicket) {
      const lastMemberAt = latestMemberAtByTicket.get(ticketId);
      if (lastMemberAt && lastMemberAt >= supportMsg.created_at) continue;

      const subject = ticketById.get(ticketId) ?? "Your ticket";
      const preview = supportMsg.body.trim()
        ? supportMsg.body.trim().slice(0, 100)
        : "Sent an image with their reply.";
      items.push({
        id: `support-reply-${supportMsg.id}`,
        title: "Support replied",
        body: `${subject}: ${preview}`,
        href: "/profile/help",
        createdAt: supportMsg.created_at,
      });
    }
  }

  items.sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );

  return items;
}
