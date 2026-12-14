"use client";

import { LiveOrb } from "@/components/ui/live-orb";

/** Decorative orbs below the login card; eyes follow pointer / touch anywhere on screen. */
export function LoginLiveOrbs() {
  return (
    <div
      className="pointer-events-none flex shrink-0 items-end justify-center gap-3 px-4 pb-5 pt-1 sm:gap-4"
      aria-hidden
    >
      <LiveOrb theme="light" size={64} interactive blink />
      <LiveOrb
        theme="light"
        variant="custom"
        size={80}
        color="#4F46E5"
        eyeColor="#FAFAFA"
        interactive
        blink
      />
      <LiveOrb
        theme="light"
        variant="webgl"
        size={64}
        colors={["#6366F1", "#8B5CF6", "#EC4899"]}
        interactive
        blink
      />
    </div>
  );
}