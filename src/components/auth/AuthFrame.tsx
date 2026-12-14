"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { PhoneFrame } from "@/components/PhoneFrame";

type Props = {
  children: ReactNode;
};

/** Picks ambient styling per auth route (login uses a light shell for the brand logo). */
export function AuthFrame({ children }: Props) {
  const pathname = usePathname();
  const ambient =
    pathname === "/login" ||
    pathname === "/signup" ||
    pathname === "/forgot-password" ||
    pathname === "/reset-password"
      ? "auth-light"
      : "auth";

  return <PhoneFrame ambient={ambient}>{children}</PhoneFrame>;
}