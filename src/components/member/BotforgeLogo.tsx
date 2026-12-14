/* eslint-disable @next/next/no-img-element */
import { BRAND } from "@/lib/branding";

type Props = {
  compact?: boolean;
  className?: string;
  showWordmark?: boolean;
};

export function BotforgeLogo({ compact, className, showWordmark = true }: Props) {
  if (compact) {
    return (
      <img
        src={BRAND.mark}
        alt={BRAND.name}
        width={36}
        height={36}
        className={className ?? "h-9 w-9 object-contain"}
      />
    );
  }

  if (!showWordmark) {
    return (
      <img
        src={BRAND.logo}
        alt={BRAND.alt}
        width={280}
        height={112}
        className={
          className ??
          "h-[4.25rem] w-auto max-w-[min(100%,320px)] object-contain object-left"
        }
      />
    );
  }

  return (
    <img
      src={BRAND.logo}
      alt={BRAND.alt}
      width={280}
      height={112}
      className={
        className ??
        "h-[4.25rem] w-auto max-w-[min(100%,320px)] object-contain object-left"
      }
    />
  );
}