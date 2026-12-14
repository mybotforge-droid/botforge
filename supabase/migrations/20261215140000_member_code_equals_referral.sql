-- Member ID and invite referral code are the same public identifier.

UPDATE public.profiles
SET member_code = referral_code
WHERE member_code IS DISTINCT FROM referral_code;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  ref_code text;
  referrer uuid;
  ref_input text;
  signup_bonus numeric := 30;
  loc_city text;
  loc_province text;
BEGIN
  ref_input := NEW.raw_user_meta_data ->> 'referral_code';

  IF ref_input IS NULL OR length(trim(ref_input)) = 0 THEN
    RAISE EXCEPTION 'referral_required';
  END IF;

  loc_city := nullif(trim(NEW.raw_user_meta_data ->> 'city_municipality'), '');
  loc_province := nullif(trim(NEW.raw_user_meta_data ->> 'province'), '');

  IF loc_city IS NULL OR loc_province IS NULL THEN
    RAISE EXCEPTION 'location_required';
  END IF;

  SELECT id INTO referrer
  FROM profiles
  WHERE referral_code = upper(trim(ref_input))
  LIMIT 1;

  IF referrer IS NULL THEN
    RAISE EXCEPTION 'invalid_referral_code';
  END IF;

  LOOP
    ref_code := upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
    EXIT WHEN NOT EXISTS (
      SELECT 1 FROM profiles
      WHERE referral_code = ref_code OR member_code = ref_code
    );
  END LOOP;

  INSERT INTO profiles (
    id,
    member_code,
    display_name,
    referral_code,
    referred_by,
    plan_slug,
    trial_ends_at,
    city_municipality,
    province
  )
  VALUES (
    NEW.id,
    ref_code,
    coalesce(NEW.raw_user_meta_data ->> 'display_name', split_part(NEW.email, '@', 1)),
    ref_code,
    referrer,
    'trial',
    now() + interval '15 days',
    loc_city,
    loc_province
  );

  INSERT INTO wallets (user_id) VALUES (NEW.id);

  PERFORM public.wallet_apply(
    NEW.id,
    'deposit'::public.wallet_bucket,
    signup_bonus,
    'signup_bonus',
    NEW.id::text,
    jsonb_build_object('reason', 'welcome')
  );

  RETURN NEW;
END;
$$;