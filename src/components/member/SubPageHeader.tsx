"use client";

import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { MemberHeaderActions } from "@/components/member/MemberHeaderActions";

/** Top bar for pages opened from the profile menu. */
export function SubPageHeader({
  title,
  back = "/profile",
}: {
  title: string;
  back?: string;
}) {
  return (
    <div className="relative z-30 flex shrink-0 items-center justify-between gap-2 px-4 pb-2 pt-3">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <Link
          href={back}
          aria-label="Back"
          className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[var(--color-border)] bg-[var(--color-card)] text-[var(--color-foreground)] shadow-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--color-ring)]"
        >
          <ChevronLeft className="h-5 w-5" />
        </Link>
        <h1 className="min-w-0 truncate text-lg font-extrabold text-[var(--color-foreground)]">
          {title}
        </h1>
      </div>
      <MemberHeaderActions />
    </div>
  );
}