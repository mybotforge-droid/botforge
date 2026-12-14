import type { ReactNode } from "react";
import { AmbientBackground } from "@/components/ui/AmbientBackground";

type Props = {
  children: ReactNode;
  className?: string;
  ambient?: "default" | "auth" | "auth-light";
};

export function PhoneFrame({ children, className = "", ambient = "default" }: Props) {
  return (
    <div
      className={`fixed inset-0 flex items-center justify-center ${
        ambient === "auth" ? "bg-[#050508]" : "bg-slate-200/90"
      }`}
    >
      <div
        id="botforge-phone-shell"
        className={`member-ambient relative flex h-[100dvh] w-[min(100vw,calc(100dvh*9/16))] flex-col overflow-hidden touch-manipulation ${className}`}
        style={{ aspectRatio: "9 / 16" }}
      >
        <AmbientBackground variant={ambient} />
        <div className="relative z-[1] flex min-h-0 flex-1 flex-col">{children}</div>
      </div>
    </div>
  );
}