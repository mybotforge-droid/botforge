-- Remove all withdrawal history for oxfordgalawan@gmail.com (test cleanup).
DO $$
DECLARE
  v_user_id uuid;
  v_deleted_ledger int;
  v_deleted_withdrawals int;
BEGIN
  SELECT id INTO v_user_id
  FROM auth.users
  WHERE lower(trim(email)) = lower(trim('oxfordgalawan@gmail.com'))
  LIMIT 1;

  IF v_user_id IS NULL THEN
    RAISE NOTICE 'User not found';
    RETURN;
  END IF;

  DELETE FROM public.wallet_ledger
  WHERE user_id = v_user_id
    AND entry_type IN ('withdrawal_request', 'withdrawal_refund');
  GET DIAGNOSTICS v_deleted_ledger = ROW_COUNT;

  DELETE FROM public.withdrawals
  WHERE user_id = v_user_id;
  GET DIAGNOSTICS v_deleted_withdrawals = ROW_COUNT;

  RAISE NOTICE 'Deleted % ledger rows, % withdrawals', v_deleted_ledger, v_deleted_withdrawals;
END;
$$;