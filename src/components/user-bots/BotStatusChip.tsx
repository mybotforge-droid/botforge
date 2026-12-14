import { cn } from "@/lib/utils";
import { USER_BOT_STATUS_LABELS } from "@/lib/user-bots/catalog";

const STYLES: Record<string, string> = {
  active: "bg-emerald-50 text-emerald-700 border-emerald-200",
  paused: "bg-amber-50 text-amber-800 border-amber-200",
  completed: "bg-sky-50 text-sky-800 border-sky-200",
  inactive: "bg-slate-100 text-slate-600 border-slate-200",
};

export function BotStatusChip({ status }: { status: string }) {
  const label = USER_BOT_STATUS_LABELS[status] ?? status;
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold capitalize",
        STYLES[status] ?? STYLES.inactive,
      )}
    >
      {label}
    </span>
  );
}