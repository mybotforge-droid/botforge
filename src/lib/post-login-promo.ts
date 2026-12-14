/** Set on successful sign-in; consumed once when the member shell mounts. */
export const POST_LOGIN_PRICING_PROMO_KEY = "botforge_post_login_pricing_promo";

export function markPostLoginPricingPromo(): void {
  try {
    sessionStorage.setItem(POST_LOGIN_PRICING_PROMO_KEY, "1");
  } catch {
    /* private mode */
  }
}

export function consumePostLoginPricingPromo(): boolean {
  try {
    const v = sessionStorage.getItem(POST_LOGIN_PRICING_PROMO_KEY);
    if (v !== "1") return false;
    sessionStorage.removeItem(POST_LOGIN_PRICING_PROMO_KEY);
    return true;
  } catch {
    return false;
  }
}

export const BOT_PRICING_EARNINGS_IMAGE = "/assets/bot-pricing-earnings-promo.png";