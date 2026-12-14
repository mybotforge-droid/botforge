# BOTFORGE

Next.js member app for bot activations, wallet, referrals, and HQ operations.

## Getting started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) (redirects to `/home`).

Copy [`.env.example`](.env.example) to `.env.local` and fill in Supabase, payments, and email settings.

## Brand assets

Logo and icons live under `public/logo/` (`Botforge App Logo.png`, `Favicon and PWA icon.png`).

## PWA (installable app)

Production builds register [`public/sw.js`](public/sw.js) and ship [`src/app/manifest.ts`](src/app/manifest.ts) (192/512 + maskable icons under `public/icons/`).

- **HTTPS** required (Vercel production or `localhost` for testing).
- **Header:** tap the **download** icon (beside Telegram) → **Add to Home Screen** or **Download APK** (`/BotForge.apk`).
- **iPhone:** use **Add to Home Screen** from the menu (Safari → Share → Add to Home Screen).
- **Offline:** navigations show [`public/offline.html`](public/offline.html) when the network is unavailable.
- Service worker is disabled in `npm run dev` so Turbopack HMR is not blocked.

## Database

Apply Supabase migrations. Each member has one public code (`member_code` = `referral_code`) used as Member ID and in invite links (`/signup?ref=`). Legacy `TVP…` / `MAG…` rows are backfilled to the referral code; the UI may still display old `TVP…` as `MAG…` until backfill runs.

## Cron (bot daily earnings)

Active bots receive one **daily earnings** ledger entry per calendar day at **11:59 PM Asia/Manila** (`vercel.json` → `59 15 * * *` UTC). History shows **11:59 PM** on that date (ledger `created_at` is stamped in the DB; cron should fire at that wall time). If a night is missed, backfill with `?accrual_date=YYYY-MM-DD`.

1. Set `CRON_SECRET` in Vercel (and `.env.local` for manual runs). Vercel cron calls send `Authorization: Bearer <CRON_SECRET>` and `x-vercel-cron: 1`.
2. Deploy so `vercel.json` registers the cron job (avoid a second dashboard cron on a different UTC schedule).
3. Set the Vercel **production domain** to `www.mybotforge.com` (or disable apex→www redirect). Cron invokes the production host; `mybotforge.com` alone returns **308** to www and scheduled cron may never reach the route.

**Referral commissions** on bot activations are credited to L1–L3 withdrawal wallets inside `purchase_user_bot` (immediate; idempotent per bot/level). Apply migration `20261215180000_bot_purchase_referral_commissions.sql`.

Manual backfill (bypasses the 23:59 time guard):

```bash
curl -X POST "https://www.mybotforge.com/api/cron/bot-accrue?accrual_date=YYYY-MM-DD" \
  -H "Authorization: Bearer $CRON_SECRET"
```

Runs are logged in `bot_accrual_cron_runs`. Ops checklist: [`docs/cron-accrual-ops.md`](docs/cron-accrual-ops.md).

## Security

Pre-launch checklist and production env reminders: [`docs/security-prelaunch.md`](docs/security-prelaunch.md). API rate limits in middleware are **per server instance** (Vercel); use a shared store (e.g. Upstash) if you need global limits.