# StarPago VPS relay (BOTFORGE)

Next.js signs StarPago requests; this service **forwards outbound API calls** from a **fixed droplet IP** StarPago allowlists.

**Webhooks (deposits & payouts)** are **not** handled here. StarPago POSTs to your live app:

`https://mybotforge.com/api/starpago/notify`

That URL comes from `NEXT_PUBLIC_APP_URL` in the Next.js deployment (see `starpagoNotifyUrl()` in `src/lib/starpago.ts`). Register the same URL in the StarPago merchant console.

## Env on droplet

| Variable | Example |
|----------|---------|
| `RELAY_SECRET` | Same as app `STARPAGO_RELAY_SECRET` |
| `STARPAGO_API_HOST` | `ph.api.starpago.com` |
| `PORT` | `8787` (nginx proxies to this) |

## nginx

Typical: `location /` → `proxy_pass http://127.0.0.1:8787;`

Point a hostname at the droplet when ready, e.g. `starpago-relay.mybotforge.com` → droplet A record. Until DNS is cut over, any working relay host (e.g. an existing VPS URL) is fine.

## App env

| Variable | Notes |
|----------|--------|
| `NEXT_PUBLIC_APP_URL` | Official site, e.g. `https://mybotforge.com` (drives notify URL & redirects) |
| `STARPAGO_RELAY_URL` | Outbound relay base URL, e.g. `https://starpago-relay.mybotforge.com` (no trailing slash) |
| `STARPAGO_RELAY_SECRET` | Bearer token matching droplet `RELAY_SECRET` |
| `STARPAGO_CALLBACK_IPS` | StarPago notify source IP(s), comma-separated |

Allowed relay paths: pay-in create/query, payout create/query, and merchant balance.