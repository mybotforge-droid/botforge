import type { Metadata } from "next";
import { BRAND } from "@/lib/branding";
import {
  buildInviteOgDescription,
  buildInviteOgTitle,
} from "@/lib/invite-share-message";

function appOrigin(): string {
  return (process.env.NEXT_PUBLIC_APP_URL ?? "https://mybotforge.com").replace(/\/$/, "");
}

export function inviteUrlForCode(referralCode: string): string {
  return `${appOrigin()}/signup?ref=${encodeURIComponent(referralCode)}`;
}

/** Open Graph / Twitter metadata for signup and Facebook share previews. */
export function buildSignupInviteMetadata(opts: {
  referralCode: string | null;
}): Metadata {
  const origin = appOrigin();
  const ogImage = `${origin}/icons/icon-512.png`;
  const code = opts.referralCode?.trim().toUpperCase() || null;

  const title = buildInviteOgTitle(code);
  const description = buildInviteOgDescription(code);

  const canonical = code ? inviteUrlForCode(code) : `${origin}/signup`;

  return {
    title,
    description,
    alternates: { canonical },
    openGraph: {
      title,
      description,
      url: canonical,
      siteName: BRAND.name,
      type: "website",
      locale: "en_PH",
      images: [
        {
          url: ogImage,
          secureUrl: ogImage,
          width: 512,
          height: 512,
          alt: BRAND.alt,
          type: "image/png",
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogImage],
    },
  };
}
