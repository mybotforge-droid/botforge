/** Canonical brand assets under `public/logo/`. */

export const BRAND = {
  /** Full lockup — login hero and member header. */
  logo: "/logo/Botforge%20App%20Logo.png",
  /** Square mark — compact header / HQ sidebar / favicon source. */
  mark: "/logo/Favicon%20and%20PWA%20icon.png",
  alt: "BOTFORGE — Activate bots • Grow your bot agents",
  name: "BOTFORGE",
  tagline: "Activate bots · Grow your bot agents",
} as const;

/** Logo gradient anchors — blue → indigo → violet → magenta */
export const BRAND_COLORS = {
  blue: "#3B82F6",
  indigo: "#4F46E5",
  violet: "#7C3AED",
  magenta: "#EC4899",
  ink: "#0F172A",
  paper: "#FFFFFF",
  wash: "#F8FAFC",
} as const;

export const PWA = {
  themeColor: BRAND_COLORS.indigo,
  backgroundColor: BRAND_COLORS.paper,
} as const;

/** Official member community (Telegram invite). */
export const TELEGRAM_COMMUNITY_URL =
  "https://t.me/+DYh_XXgiJrphNDg1" as const;

/** Android package served from `public/botforge.apk`. */
export const APP_APK_PATH = "/botforge.apk" as const;