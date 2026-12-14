-- Ledger/earnings created_at = 11:59 PM Manila on the accrual calendar day.

DROP FUNCTION IF EXISTS public.wallet_apply(uuid, public.wallet_bucket, numeric, text, text, jsonb);

CREATE OR REPLACE FUNCTION public.wallet_apply(
  p_user_id uuid,
  p_bucket public.wallet_bucket,
  p_delta numeric,
  p_entry_type text,
  p_reference_id text DEFAULT NULL,
  p_meta jsonb DEFAULT '{}'::jsonb,
  p_recorded_at timestamptz DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  d numeric;
  s numeric;
  w numeric;
BEGIN
  SELECT deposit_balance, spending_balance, withdrawal_balance
  INTO d, s, w
  FROM wallets
  WHERE user_id = p_user_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'wallet_not_found';
  END IF;

  IF p_bucket = 'deposit' THEN d := d + p_delta;
  ELSIF p_bucket = 'spending' THEN s := s + p_delta;
  ELSE w := w + p_delta;
  END IF;

  IF d < 0 OR s < 0 OR w < 0 THEN
    RAISE EXCEPTION 'insufficient_balance';
  END IF;

  UPDATE wallets
  SET
    deposit_balance = d,
    spending_balance = s,
    withdrawal_balance = w,
    updated_at = now()
  WHERE user_id = p_user_id;

  INSERT INTO wallet_ledger (
    user_id,
    bucket,
    amount,
    entry_type,
    reference_id,
    metadata,
    created_at
  )
  VALUES (
    p_user_id,
    p_bucket,
    p_delta,
    p_entry_type,
    p_reference_id,
    p_meta,
    COALESCE(p_recorded_at, now())
  );
END;
$$;

REVOKE ALL ON FUNCTION public.wallet_apply(uuid, public.wallet_bucket, numeric, text, text, jsonb, timestamptz) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.wallet_apply(uuid, public.wallet_bucket, numeric, text, text, jsonb, timestamptz) FROM anon, authenticated;
GRANT EXECUTE ON FUNCTION public.wallet_apply(uuid, public.wallet_bucket, numeric, text, text, jsonb, timestamptz) TO service_role;

CREATE OR REPLACE FUNCTION public.accrue_user_bot(
  p_bot_id uuid,
  p_accrual_date date
)
RETURNS public.user_bots
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  bot public.user_bots;
  created_ph date;
  ends_ph date;
  ref text;
  ref_id text;
  accrual_ts timestamptz;
  new_accrued_days integer;
BEGIN
  SELECT * INTO bot
  FROM public.user_bots
  WHERE id = p_bot_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'bot_not_found';
  END IF;

  IF bot.status <> 'active' THEN
    RETURN bot;
  END IF;

  IF bot.daily_earnings_snapshot <= 0 THEN
    RETURN bot;
  END IF;

  created_ph := (timezone('Asia/Manila', bot.created_at))::date;
  ends_ph := (timezone('Asia/Manila', bot.ends_at))::date;

  IF created_ph > p_accrual_date THEN
    RETURN bot;
  END IF;

  IF ends_ph < p_accrual_date THEN
    UPDATE public.user_bots
    SET status = 'completed', updated_at = now()
    WHERE id = bot.id
    RETURNING * INTO bot;
    RETURN bot;
  END IF;

  IF bot.last_accrued_on IS NOT NULL AND bot.last_accrued_on >= p_accrual_date THEN
    RETURN bot;
  END IF;

  ref := to_char(p_accrual_date, 'YYYY-MM-DD');
  ref_id := bot.id::text || ':' || ref;
  accrual_ts := (p_accrual_date::text || ' 23:59:00')::timestamp AT TIME ZONE 'Asia/Manila';

  INSERT INTO public.earnings_transactions (
    user_id,
    bot_id,
    transaction_type,
    amount,
    description,
    reference,
    created_at
  )
  VALUES (
    bot.user_id,
    bot.id,
    'daily_accrual',
    bot.daily_earnings_snapshot,
    'Daily earnings',
    ref,
    accrual_ts
  );

  PERFORM public.wallet_apply(
    bot.user_id,
    'withdrawal'::public.wallet_bucket,
    bot.daily_earnings_snapshot,
    'bot_daily_accrual',
    ref_id,
    jsonb_build_object(
      'bot_id', bot.id,
      'accrual_date', ref,
      'bot_name', bot.bot_name
    ),
    accrual_ts
  );

  new_accrued_days := bot.accrued_days + 1;

  UPDATE public.user_bots
  SET
    last_accrued_on = p_accrual_date,
    accrued_days = new_accrued_days,
    status = CASE
      WHEN new_accrued_days >= duration_days_snapshot OR ends_ph <= p_accrual_date
        THEN 'completed'::public.user_bot_status
      ELSE status
    END,
    updated_at = now()
  WHERE id = bot.id
  RETURNING * INTO bot;

  RETURN bot;
END;
$$;

REVOKE ALL ON FUNCTION public.accrue_user_bot(uuid, date) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.accrue_user_bot(uuid, date) FROM anon, authenticated;
GRANT EXECUTE ON FUNCTION public.accrue_user_bot(uuid, date) TO service_role;