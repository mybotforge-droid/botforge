# Bot daily accrual — Vercel cron checklist

**Repo schedule:** `vercel.json` → `59 15 * * *` UTC = **11:59 PM Asia/Manila**.

**Ledger timestamps** are always stamped **11:59 PM Manila** for the accrual date in Postgres (independent of when the cron handler runs).

## Before relying on automation

1. **Production domain** — In Vercel → Domains, set **`www.mybotforge.com`** as the production hostname. Apex `mybotforge.com` returns **308** to www; cron may not execute the route on apex.
2. **`CRON_SECRET`** — Set in Vercel Production env. Vercel cron sends `Authorization: Bearer <CRON_SECRET>` and `x-vercel-cron: 1`.
3. **Single cron job** — Project → **Cron Jobs**:
   - Keep **one** job for `GET /api/cron/bot-accrue` matching `vercel.json`.
   - **Remove** stray dashboard crons (e.g. `18 16 * * *` UTC ≈ **00:18 Manila**). Those runs used to log `skipped_before_time` every night until the handler credited the **prior** Manila day for early-morning Vercel requests.
   - After editing `vercel.json`, **redeploy** so the dashboard and file stay aligned.
4. **Smoke test** (manual Bearer, optional backfill date):
   ```bash
   curl -sS -o /dev/null -w "%{http_code}" \
     -H "Authorization: Bearer $CRON_SECRET" \
     https://www.mybotforge.com/api/cron/bot-accrue
   ```
   Expect **401** without secret. With secret: **200** JSON (`accrued` or `skipped` depending on Manila time).

## How the handler picks the accrual date

| Situation | Accrual date |
|-----------|----------------|
| `?accrual_date=YYYY-MM-DD` | Override (backfill) |
| Manila time ≥ 11:59 PM | Today (Manila) |
| `x-vercel-cron: 1` **or** valid `Bearer CRON_SECRET`, and Manila **00:00–03:59** | **Yesterday** (prior Manila day) |
| Other manual calls before 11:59 PM | Skip (`skipped_before_time`) |

Cron run rows store `detail.resolved_via`, `manila_clock`, and `run_utc` for debugging.

## After each night

```sql
SELECT manila_date, status, accrued_count, detail->>'resolved_via' AS via, created_at
FROM bot_accrual_cron_runs
ORDER BY created_at DESC
LIMIT 5;
```

Expect **`accrued`** for the Manila date that just ended (e.g. after a 00:18 run, `manila_date` should be **yesterday**, `resolved_via` = `vercel_cron_prior_day` until the schedule matches 23:59 Manila).

**Backfill** when needed:

```bash
curl -X POST "https://www.mybotforge.com/api/cron/bot-accrue?accrual_date=YYYY-MM-DD" \
  -H "Authorization: Bearer $CRON_SECRET"
```

Vercel function logs include `[cron/bot-accrue]` with `accrualDate`, `resolvedVia`, and `vercelCron`.