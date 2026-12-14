-- Pay L1–L3 referral commissions when a downline forges a bot (same transaction as purchase).

CREATE UNIQUE INDEX IF NOT EXISTS wallet_ledger_referral_bot_level_uniq
  ON public.wallet_ledger (user_id, entry_type, reference_id)
  WHERE entry_type = 'referral_upgrade'
    AND reference_id ~ '^bot:[0-9a-f-]+:(L1|L2|L3)$';

CREATE OR REPLACE FUNCTION public.distribute_bot_purchase_referrals(
  p_buyer_id uuid,
  p_base_amount numeric,
  p_bot_id uuid
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  l1 uuid;
  l2 uuid;
  l3 uuid;
  reward numeric;
  ref text;
BEGIN
  IF p_base_amount IS NULL OR p_base_amount <= 0 THEN
    RETURN;
  END IF;

  SELECT referred_by INTO l1
  FROM public.profiles
  WHERE id = p_buyer_id;

  IF l1 IS NULL THEN
    RETURN;
  END IF;

  SELECT referred_by INTO l2
  FROM public.profiles
  WHERE id = l1;

  IF l2 IS NOT NULL THEN
    SELECT referred_by INTO l3
    FROM public.profiles
    WHERE id = l2;
  END IF;

  ref := 'bot:' || p_bot_id::text || ':L1';
  IF NOT EXISTS (
    SELECT 1 FROM public.wallet_ledger
    WHERE user_id = l1
      AND entry_type = 'referral_upgrade'
      AND reference_id = ref
  ) THEN
    reward := round(p_base_amount * 0.20, 2);
    IF reward > 0 THEN
      PERFORM public.wallet_apply(
        l1,
        'withdrawal'::public.wallet_bucket,
        reward,
        'referral_upgrade',
        ref,
        jsonb_build_object('from_user', p_buyer_id, 'level', 'L1')
      );
    END IF;
  END IF;

  IF l2 IS NOT NULL THEN
    ref := 'bot:' || p_bot_id::text || ':L2';
    IF NOT EXISTS (
      SELECT 1 FROM public.wallet_ledger
      WHERE user_id = l2
        AND entry_type = 'referral_upgrade'
        AND reference_id = ref
    ) THEN
      reward := round(p_base_amount * 0.02, 2);
      IF reward > 0 THEN
        PERFORM public.wallet_apply(
          l2,
          'withdrawal'::public.wallet_bucket,
          reward,
          'referral_upgrade',
          ref,
          jsonb_build_object('from_user', p_buyer_id, 'level', 'L2')
        );
      END IF;
    END IF;
  END IF;

  IF l3 IS NOT NULL THEN
    ref := 'bot:' || p_bot_id::text || ':L3';
    IF NOT EXISTS (
      SELECT 1 FROM public.wallet_ledger
      WHERE user_id = l3
        AND entry_type = 'referral_upgrade'
        AND reference_id = ref
    ) THEN
      reward := round(p_base_amount * 0.01, 2);
      IF reward > 0 THEN
        PERFORM public.wallet_apply(
          l3,
          'withdrawal'::public.wallet_bucket,
          reward,
          'referral_upgrade',
          ref,
          jsonb_build_object('from_user', p_buyer_id, 'level', 'L3')
        );
      END IF;
    END IF;
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.distribute_bot_purchase_referrals(uuid, numeric, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.distribute_bot_purchase_referrals(uuid, numeric, uuid) TO service_role;

CREATE OR REPLACE FUNCTION public.purchase_user_bot(
  p_user_id uuid,
  p_bot_id uuid,
  p_bot_name text,
  p_bot_type_id uuid,
  p_avatar_id uuid
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_existing uuid;
  v_type public.bot_types%ROWTYPE;
  v_avatar public.bot_avatars%ROWTYPE;
  v_norm text;
  v_ends timestamptz;
  v_deposit numeric;
  v_withdrawal numeric;
  v_shortfall numeric;
BEGIN
  SELECT id INTO v_existing
  FROM user_bots
  WHERE id = p_bot_id AND user_id = p_user_id;

  IF FOUND THEN
    RETURN v_existing;
  END IF;

  v_norm := lower(trim(p_bot_name));

  IF length(v_norm) < 3 OR length(trim(p_bot_name)) > 40 THEN
    RAISE EXCEPTION 'invalid_bot_name';
  END IF;

  IF EXISTS (
    SELECT 1 FROM user_bots
    WHERE user_id = p_user_id AND normalized_bot_name = v_norm
  ) THEN
    RAISE EXCEPTION 'duplicate_name';
  END IF;

  SELECT * INTO v_type
  FROM bot_types
  WHERE id = p_bot_type_id AND is_active = true;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'invalid_bot_type';
  END IF;

  SELECT * INTO v_avatar
  FROM bot_avatars
  WHERE id = p_avatar_id AND is_active = true;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'invalid_avatar';
  END IF;

  IF EXISTS (
    SELECT 1 FROM wallet_ledger
    WHERE user_id = p_user_id
      AND entry_type = 'user_bot_purchase'
      AND reference_id = p_bot_id::text
  ) THEN
    RAISE EXCEPTION 'purchase_inconsistent';
  END IF;

  SELECT deposit_balance, withdrawal_balance
  INTO v_deposit, v_withdrawal
  FROM wallets
  WHERE user_id = p_user_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'wallet_not_found';
  END IF;

  IF v_deposit < v_type.price THEN
    IF v_deposit + v_withdrawal < v_type.price THEN
      RAISE EXCEPTION 'insufficient_balance';
    END IF;
    v_shortfall := v_type.price - v_deposit;
    PERFORM public.wallet_transfer_internal(
      p_user_id,
      'withdrawal'::public.wallet_bucket,
      'deposit'::public.wallet_bucket,
      v_shortfall
    );
  END IF;

  PERFORM public.wallet_apply(
    p_user_id,
    'deposit'::public.wallet_bucket,
    -v_type.price,
    'user_bot_purchase',
    p_bot_id::text,
    jsonb_build_object(
      'bot_type_id', p_bot_type_id,
      'bot_type_slug', v_type.slug,
      'bot_name', trim(p_bot_name)
    )
  );

  v_ends := now() + (v_type.duration_days || ' days')::interval;

  INSERT INTO user_bots (
    id,
    user_id,
    bot_type_id,
    bot_name,
    normalized_bot_name,
    avatar_id,
    purchase_price,
    daily_earnings_snapshot,
    duration_days_snapshot,
    status,
    ends_at
  )
  VALUES (
    p_bot_id,
    p_user_id,
    p_bot_type_id,
    trim(p_bot_name),
    v_norm,
    p_avatar_id,
    v_type.price,
    v_type.daily_earnings,
    v_type.duration_days,
    'active',
    v_ends
  );

  PERFORM public.distribute_bot_purchase_referrals(p_user_id, v_type.price, p_bot_id);

  RETURN p_bot_id;
EXCEPTION
  WHEN unique_violation THEN
    RAISE EXCEPTION 'duplicate_name';
END;
$$;