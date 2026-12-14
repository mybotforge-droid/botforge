"use client";

import Link from "next/link";
import { Bot } from "lucide-react";
import type { ReactNode } from "react";
import { BotforgeLogo } from "@/components/member/BotforgeLogo";
import { MemberHeaderActions } from "@/components/member/MemberHeaderActions";

type Props = {
  variant?: "default" | "title";
  title?: string;
  trailing?: ReactNode;
  showProfile?: boolean;
};

export function MintHeader({
  variant = "default",
  title,
  trailing,
  showProfile = true,
}: Props) {
  return (
    <header className="relative z-30 flex shrink-0 items-center justify-between gap-2 px-4 pb-2 pt-3">
      {variant === "title" && title ? (
        <h1 className="min-w-0 truncate text-xl font-extrabold text-[var(--color-foreground)]">
          {title}
        </h1>
      ) : (
        <BotforgeLogo />
      )}
      <MemberHeaderActions trailing={trailing} showProfile={showProfile} />
    </header>
  );
}

export function BotAgentsLink({ count }: { count: number }) {
  return (
    <Link
      href="/packages"
      className="flex cursor-pointer items-center gap-1.5 rounded-full border border-[var(--color-border)] bg-[var(--color-card)] px-3 py-1.5 text-xs font-bold text-[var(--color-foreground)] shadow-sm"
    >
      <Bot className="h-4 w-4 text-[var(--color-accent)]" />
      My bot agents
      <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[var(--color-accent)] px-1 text-[10px] font-bold text-[var(--color-on-accent)]">
        {count}
      </span>
    </Link>
  );
}