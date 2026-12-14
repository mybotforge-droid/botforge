import { TELEGRAM_COMMUNITY_URL } from "@/lib/branding";

function TelegramIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden
      className={className}
      fill="currentColor"
    >
      <path d="M9.78 15.28 9.5 19.5c.43 0 .62-.19.85-.41l2.04-1.96 4.23 3.11c.78.43 1.33.21 1.54-.72l2.78-13.06h.01c.25-1.16-.42-1.61-1.18-1.33L2.74 10.04c-1.13.44-1.11 1.07-.19 1.35l4.86 1.52L18.9 6.1c.51-.34.98-.15.6.19" />
    </svg>
  );
}

const headerIconShell =
  "flex h-10 w-10 cursor-pointer items-center justify-center rounded-full shadow-[0_0_0_1px_rgba(15,23,42,0.06),0_4px_12px_rgba(15,23,42,0.06)] ring-1 transition active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--color-ring)]";

/** Telegram community — header, beside notifications. */
export function TelegramHeaderLink() {
  return (
    <a
      href={TELEGRAM_COMMUNITY_URL}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Join BOTFORGE on Telegram"
      className={`${headerIconShell} bg-[#229ED9] text-white ring-[#1ba3e0]/50 hover:bg-[#1d8ec7]`}
    >
      <TelegramIcon className="h-[1.125rem] w-[1.125rem]" />
    </a>
  );
}