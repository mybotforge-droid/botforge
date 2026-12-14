"use client";

import { MintHeader } from "@/components/mint/MintHeader";

type Props = {
  variant?: "default" | "profile";
};

/** Legacy wrapper — prefer MintHeader in new screens. */
export function MemberHeader({ variant = "default" }: Props) {
  if (variant === "profile") {
    return <MintHeader variant="title" title="Account" />;
  }
  return <MintHeader />;
}