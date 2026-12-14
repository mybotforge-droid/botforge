type Pill = {
  label: string;
  value: string;
  tone?: "mint" | "lavender" | "blue";
};

const tones: Record<NonNullable<Pill["tone"]>, string> = {
  mint: "bg-indigo-500/10 text-indigo-700 ring-1 ring-indigo-500/20",
  lavender: "bg-violet-500/10 text-violet-700 ring-1 ring-violet-500/20",
  blue: "bg-blue-500/10 text-blue-700 ring-1 ring-blue-500/20",
};

export function MintStatPills({ items }: { items: Pill[] }) {
  return (
    <div className="grid grid-cols-3 gap-2">
      {items.map((item) => (
        <div
          key={item.label}
          className={`rounded-2xl px-2 py-2.5 text-center ${tones[item.tone ?? "lavender"]}`}
        >
          <p className="text-[9px] font-semibold uppercase tracking-wide opacity-80">
            {item.label}
          </p>
          <p className="mt-0.5 text-xs font-extrabold tabular-nums sm:text-sm">{item.value}</p>
        </div>
      ))}
    </div>
  );
}