-- Backfilled bot daily rows should show the intended accrual evening, not migration run time.

UPDATE public.wallet_ledger
SET created_at = timestamptz '2026-12-14 23:49:00+08:00'
WHERE entry_type = 'bot_daily_accrual'
  AND reference_id LIKE '%:2026-12-14';

UPDATE public.earnings_transactions
SET created_at = timestamptz '2026-12-14 23:49:00+08:00'
WHERE transaction_type = 'daily_accrual'
  AND reference = '2026-12-14';