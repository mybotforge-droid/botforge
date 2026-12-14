-- Credit withdrawal wallet on bot daily accrual; backfill ledger for rows already in earnings_transactions.

CREATE UNIQUE INDEX IF NOT EXISTS wallet_ledger_bot_daily_accrual_uniq
  ON public.wallet_ledger (user_id, entry_type, reference_id)
  WHERE entry_type = 'bot_daily_accrual' AND reference_id IS NOT NULL;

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

  INSERT INTO public.earnings_transactions (
    user_id,
    bot_id,
    transaction_type,
    amount,
    description,
    reference
  )
  VALUES (
    bot.user_id,
    bot.id,
    'daily_accrual',
    bot.daily_earnings_snapshot,
    'Daily earnings',
    ref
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
    )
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

-- Wallet credit for daily_accrual rows created before this migration (idempotent).
DO $$
DECLARE
  r RECORD;
  ref_id text;
BEGIN
  FOR r IN
    SELECT et.user_id, et.bot_id, et.amount, et.reference
    FROM public.earnings_transactions et
    WHERE et.transaction_type = 'daily_accrual'
      AND et.reference IS NOT NULL
    ORDER BY et.created_at
  LOOP
    ref_id := r.bot_id::text || ':' || r.reference;
    IF EXISTS (
      SELECT 1
      FROM public.wallet_ledger wl
      WHERE wl.user_id = r.user_id
        AND wl.entry_type = 'bot_daily_accrual'
        AND wl.reference_id = ref_id
    ) THEN
      CONTINUE;
    END IF;

    PERFORM public.wallet_apply(
      r.user_id,
      'withdrawal'::public.wallet_bucket,
      r.amount,
      'bot_daily_accrual',
      ref_id,
      jsonb_build_object('bot_id', r.bot_id, 'accrual_date', r.reference)
    );
  END LOOP;
END $$;

REVOKE ALL ON FUNCTION public.accrue_user_bot(uuid, date) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.accrue_user_bot(uuid, date) FROM anon, authenticated;
GRANT EXECUTE ON FUNCTION public.accrue_user_bot(uuid, date) TO service_role;