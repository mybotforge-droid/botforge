import type { ReactNode } from "react";
import { ArrowRight } from "lucide-react";

type Props = {
  children: ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  type?: "button" | "submit";
  className?: string;
  variant?: "blue" | "mint";
  showArrow?: boolean;
};

export function MintPrimaryButton({
  children,
  onClick,
  disabled,
  type = "button",
  className = "",
  variant = "mint",
  showArrow = true,
}: Props) {
  const bg =
    variant === "blue"
      ? "bg-gradient-to-r from-blue-600 to-indigo-600"
      : "bg-gradient-to-r from-indigo-600 via-violet-600 to-violet-700";

  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      className={`flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl py-3.5 text-sm font-bold text-[var(--color-on-accent)] shadow-[0_8px_24px_rgba(79,70,229,0.28)] transition duration-200 active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-ring)] disabled:cursor-not-allowed disabled:opacity-55 ${bg} ${className}`}
    >
      {children}
      {showArrow && !disabled ? (
        <ArrowRight className="h-4 w-4" strokeWidth={2.5} />
      ) : null}
    </button>
  );
}