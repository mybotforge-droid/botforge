# Bot daily accrual — Vercel cron checklist

Schedule: `vercel.json` → `59 15 * * *` UTC = **11:59 PM Asia/Manila** nightly.

## Before relying on automation

1. **Production domain** — In Vercel → Domains, set **`www.mybotforge.com`** as the production hostname. Apex `mybotforge.com` returns **308** to www; cron may not execute the route on apex.
2. **`CRON_SECRET`** — Set in Vercel Production env. Vercel cron sends `Authorization: Bearer <CRON_SECRET>` and `x-vercel-cron: 1`.
3. **Single cron job** — Project → Cron Jobs: one entry for `GET /api/cron/bot-accrue` from `vercel.json` (no extra dashboard cron on a wrong schedule).
4. **Smoke test** (no date override):
   ```bash
   curl -sS -o /dev/null -w "%{http_code}" \
     -H "Authorization: Bearer $CRON_SECRET" \
     https://www.mybotforge.com/api/cron/bot-accrue
   ```
   Expect **401** without secret, **200** or skipped JSON with valid secret after 11:59 Manila.

## After each night

```sql
SELECT manila_date, status, accrued_count, created_at
FROM bot_accrual_cron_runs
ORDER BY created_at DESC
LIMIT 3;
```

Vercel function logs include `[cron/bot-accrue]` with `accrualDate`, `host`, and `vercelCron`.