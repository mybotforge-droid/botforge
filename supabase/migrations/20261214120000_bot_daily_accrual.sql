-- Daily bot earnings accrual (Asia/Manila calendar days; idempotent per bot per date)

ALTER TABLE public.user_bots
  ADD COLUMN IF NOT EXISTS last_accrued_on date,
  ADD COLUMN IF NOT EXISTS accrued_days integer NOT NULL DEFAULT 0;

CREATE UNIQUE INDEX IF NOT EXISTS earnings_transactions_daily_accrual_uniq
  ON public.earnings_transactions (bot_id, reference)
  WHERE transaction_type = 'daily_accrual' AND reference IS NOT NULL;

CREATE TABLE IF NOT EXISTS public.bot_accrual_cron_runs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  manila_date date NOT NULL,
  status text NOT NULL,
  accrued_count integer NOT NULL DEFAULT 0,
  detail jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS bot_accrual_cron_runs_date
  ON public.bot_accrual_cron_runs (manila_date DESC, created_at DESC);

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

CREATE OR REPLACE FUNCTION public.accrue_all_user_bots(p_accrual_date date)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  bot_id uuid;
  accrued int := 0;
  skipped int := 0;
  errors jsonb := '[]'::jsonb;
  prev_last date;
  result public.user_bots;
  max_errors constant int := 50;
BEGIN
  FOR bot_id IN
    SELECT ub.id
    FROM public.user_bots ub
    WHERE ub.status = 'active'
    ORDER BY ub.id
  LOOP
    BEGIN
      SELECT ub.last_accrued_on INTO prev_last
      FROM public.user_bots ub
      WHERE ub.id = bot_id;

      result := public.accrue_user_bot(bot_id, p_accrual_date);

      IF result.last_accrued_on = p_accrual_date
         AND (prev_last IS NULL OR prev_last < p_accrual_date) THEN
        accrued := accrued + 1;
      ELSE
        skipped := skipped + 1;
      END IF;
    EXCEPTION
      WHEN others THEN
        skipped := skipped + 1;
        IF jsonb_array_length(errors) < max_errors THEN
          errors := errors || jsonb_build_array(
            jsonb_build_object('bot_id', bot_id, 'message', SQLERRM)
          );
        END IF;
    END;
  END LOOP;

  RETURN jsonb_build_object(
    'ok', true,
    'accrual_date', p_accrual_date,
    'accrued', accrued,
    'skipped', skipped,
    'errors', errors
  );
END;
$$;

REVOKE ALL ON FUNCTION public.accrue_user_bot(uuid, date) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.accrue_all_user_bots(date) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.accrue_user_bot(uuid, date) TO service_role;
GRANT EXECUTE ON FUNCTION public.accrue_all_user_bots(date) TO service_role;

ALTER TABLE public.bot_accrual_cron_runs ENABLE ROW LEVEL SECURITY;