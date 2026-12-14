import type { ReactNode } from "react";

type Props = {
  children: ReactNode;
  title?: string;
  header?: ReactNode;
  className?: string;
};

export function MintScreen({ children, title, header, className = "" }: Props) {
  return (
    <div className={`relative flex min-h-0 flex-1 flex-col ${className}`}>
      {header}
      {!header && title ? (
        <div className="shrink-0 px-4 pb-2 pt-3">
          <h1 className="text-xl font-extrabold text-[var(--color-foreground)]">{title}</h1>
        </div>
      ) : null}
      <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
    </div>
  );
}