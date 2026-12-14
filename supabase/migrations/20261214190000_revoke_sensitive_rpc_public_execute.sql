-- Cron, bot purchase, and referral payout RPCs must only run via service_role (Next.js API).
-- PostgREST exposes functions to anon/authenticated unless EXECUTE is revoked.

REVOKE ALL ON FUNCTION public.accrue_user_bot(uuid, date) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.accrue_user_bot(uuid, date) FROM anon, authenticated;
GRANT EXECUTE ON FUNCTION public.accrue_user_bot(uuid, date) TO service_role;

REVOKE ALL ON FUNCTION public.accrue_all_user_bots(date) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.accrue_all_user_bots(date) FROM anon, authenticated;
GRANT EXECUTE ON FUNCTION public.accrue_all_user_bots(date) TO service_role;

REVOKE ALL ON FUNCTION public.distribute_bot_purchase_referrals(uuid, numeric, uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.distribute_bot_purchase_referrals(uuid, numeric, uuid) FROM anon, authenticated;
GRANT EXECUTE ON FUNCTION public.distribute_bot_purchase_referrals(uuid, numeric, uuid) TO service_role;