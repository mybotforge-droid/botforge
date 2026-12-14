# Member UI assets

- `branding/mintagent-logo.png` — **source of truth** for the brand lockup (edit this, then run `python scripts/build-brand-assets.py`)
- `branding/mintagent-brand.png` — canonical full logo (login + member header)
- `branding/mintagent-mark-brand.png` — square mark (compact header / HQ)
- `wallet/deposit.png`, `spending.png`, `withdrawal.png`
- `plans/{slug}.png` — bot tier hero badges (9 paid tiers)
- `stats/play.png`, `coins.png`, `chart.png`, `moneybag.png`
- `income/*.png` — wallet history row icons
- `ui/ambient-glow.png` — optional PhoneFrame overlay

Plan hero PNGs live in `plans/`. Optional Blender script: `scripts/blender_render_plan_badges.py`.