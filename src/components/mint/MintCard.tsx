import type { ReactNode } from "react";

type Props = {
  children: ReactNode;
  className?: string;
  padding?: boolean;
};

export function MintCard({ children, className = "", padding = true }: Props) {
  return (
    <div
      className={`mint-card overflow-hidden ${padding ? "p-4" : ""} ${className}`}
    >
      {children}
    </div>
  );
}