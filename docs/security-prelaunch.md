# Pre-launch security checklist (BOTFORGE)

Last reviewed: 2026-03-15. Wallet **cash-in / cash-out business rules** are unchanged; hardening is limited to idempotency, headers, rate limits, and error sanitization.

## 22-point checklist

| # | Area | Status | Notes |
|---|------|--------|-------|
| 1 | Authentication | Pass | Supabase Auth; optional Turnstile on login |
| 2 | Authorization | Pass | HQ via `app_metadata` role; wallet RPCs service_role only |
| 3 | HTTPS & TLS | Pass-with-notes | Enforce HTTPS on Vercel; HSTS set in production via middleware headers |
| 4 | Input validation | Pass | Withdraw/top-up clamps; StarPago name/mobile validators |
| 5 | Rate limiting | Pass-with-notes | In-memory per instance ([`src/middleware.ts`](../src/middleware.ts)); consider Upstash for multi-region later |
| 6 | Error handling | Pass | Generic client errors in production for login/withdraw |
| 7 | Data encryption | Pass-with-notes | TLS in transit; Supabase at rest; no custom field encryption |
| 8 | Logging & auditing | Pass-with-notes | HQ audit log; cron run log; avoid logging secrets |
| 9 | Brute force protection | Pass-with-notes | Login/forgot-password rate limits + Turnstile when configured |
| 10 | API versioning | N/A | Single-app `/api/*` surface |
| 11 | Security headers | Pass | CSP baseline, X-Frame-Options, nosniff, HSTS (prod) |
| 12 | CORS | Pass | Same-origin Next app; payment callbacks are server-to-server |
| 13 | Token security | Pass | Supabase session cookies; short-lived JWT refresh via SSR |
| 14 | Database security | Pass | RLS on member tables; `wallet_apply` revoked from `authenticated` |
| 15 | File upload security | Pass-with-notes | Avatar bucket policies; type/size in UI |
| 16 | API documentation | Pass | No public OpenAPI exposing internals |
| 17 | Debug mode | Pass | StarPago debug only in `NODE_ENV=development` |
| 18 | Session management | Pass | Supabase logout; middleware session refresh |
| 19 | Dependency security | Pass | `npm audit fix` applied 2026-03-15 (0 vulnerabilities); re-audit on upgrades |
| 20 | Environment variables | Pass-with-notes | See [`.env.example`](../.env.example); never prefix secrets with `NEXT_PUBLIC_` |
| 21 | Performance review | Pass-with-notes | Ongoing; cron `maxDuration` 300s for accrual |
| 22 | OWASP / pen test | Deferred | External pen test recommended post-launch |

## Money paths (unchanged logic)

- **Cash-in:** `POST /api/wallet/topup` → StarPago order → `POST /api/starpago/notify` (IP + signature) → `creditStarpagoDeposit` (atomic pending→paid row) → `wallet_apply`.
- **Cash-out:** `POST /api/wallet/withdraw` → ledger reserve → HQ/StarPago payout + notify branch.

## Production ops reminders

1. `NEXT_PUBLIC_APP_URL=https://mybotforge.com`
2. `CRON_SECRET` set in Vercel only (must match manual backfill Bearer token)
3. Vercel **production domain** is `www.mybotforge.com` so `/api/cron/bot-accrue` is not skipped by apex `308` redirect
4. `STARPAGO_CALLBACK_IPS` matches StarPago notify egress
5. `SUPABASE_SERVICE_ROLE_KEY` server-only (Vercel env, not exposed to browser)
6. Enable Turnstile keys for login abuse resistance
7. `WITHDRAWAL_NOTIFY_EMAIL=mybotforge@gmail.com` for withdrawal and top-up paid ops alerts (Resend)

## Rate limits (POST, per IP per instance)

| Route | Max / minute |
|-------|----------------|
| `/api/auth/login` | 20 |
| `/api/auth/forgot-password` | 10 |
| `/api/wallet/withdraw` | 15 |
| `/api/wallet/topup` | 20 |
| `/api/starpago/deposits` | 20 |
| `/api/starpago/notify` | 120 |

## Dependency audit (2026-03-15)

Before release: `npm audit` and `npm audit fix` (dev-toolchain transitive deps; not in production wallet paths).

Last run reported **8 issues** (1 critical `cross-spawn`, 7 moderate `minimatch` via ESLint/typescript-eslint). `npm audit fix` applied where available; re-run audit after major dependency upgrades.

## Supabase advisors (applied)

- **RPC execute:** Migration [`20261214190000_revoke_sensitive_rpc_public_execute.sql`](../supabase/migrations/20261214190000_revoke_sensitive_rpc_public_execute.sql) revokes `anon` / `authenticated` execute on `accrue_*` and `distribute_bot_purchase_referrals` (service_role only). Does not change cash-in/out flows.
- **RLS no policy** on `hq_audit_log` and `bot_accrual_cron_runs`: intentional (no member access; service role writes only).
- **Leaked password protection:** Enable in Supabase Dashboard → Auth → Password security (HaveIBeenPwned check).