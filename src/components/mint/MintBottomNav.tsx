"use client";

import { useMemo } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useImmersiveWatch } from "@/components/member/ImmersiveWatchContext";
import { MeniscusTabBar, type MeniscusItem } from "@/components/ui/meniscus-liquid-tab-bar";
import { BRAND_COLORS } from "@/lib/branding";

const TAB_ROUTES = ["/home", "/bots", "/team", "/profile"] as const;

const BOT_NAV_AVATAR = "/assets/Glowing%20Neon%20Robot%20Avatar.png";

/** 24×24 stroke paths (Lucide-compatible) for Meniscus icons */
const ICONS = {
  home: (
    <>
      <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
      <path d="M9 22v-6h6v6" />
    </>
  ),
  team: (
    <>
      <rect x="16" y="16" width="6" height="6" rx="1" />
      <rect x="2" y="16" width="6" height="6" rx="1" />
      <rect x="9" y="2" width="6" height="6" rx="1" />
      <path d="M5 16v-3a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v3" />
      <path d="M12 12V8" />
    </>
  ),
  me: (
    <>
      <circle cx="12" cy="8" r="5" />
      <path d="M20 21a8 8 0 0 0-16 0" />
    </>
  ),
};

const MENISCUS_ITEMS: MeniscusItem[] = [
  { label: "Home", icon: ICONS.home, accent: BRAND_COLORS.indigo },
  { label: "My Bots", iconImage: BOT_NAV_AVATAR, accent: BRAND_COLORS.violet },
  { label: "Team", icon: ICONS.team, accent: "#9333ea" },
  { label: "Profile", icon: ICONS.me, accent: BRAND_COLORS.magenta },
];

function activeTabIndex(pathname: string): number {
  const i = TAB_ROUTES.findIndex(
    (href) => pathname === href || pathname.startsWith(`${href}/`),
  );
  return i >= 0 ? i : 0;
}

export function MintBottomNav() {
  const pathname = usePathname();
  const router = useRouter();
  const { immersive } = useImmersiveWatch();

  const selected = useMemo(() => activeTabIndex(pathname), [pathname]);

  if (immersive) return null;

  return (
    <nav className="pointer-events-none relative z-20 shrink-0 px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-1">
      <div className="pointer-events-auto mx-auto w-full max-w-md">
        <MeniscusTabBar
          items={MENISCUS_ITEMS}
          value={selected}
          onChange={(index) => {
            const href = TAB_ROUTES[index];
            if (href && index !== selected) router.push(href);
          }}
          theme="light"
          stiffness={150}
          liquid={1}
          height={76}
          ariaLabel="Main navigation"
          className="w-full"
        />
      </div>
    </nav>
  );
}