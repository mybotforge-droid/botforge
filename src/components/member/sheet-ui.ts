/** Shared light theme classes for bottom sheets (Botforge indigo accent). */

export const sheetForm = "space-y-3 p-5 pt-1";
export const sheetHeader = "mb-2 flex items-center justify-between gap-3";
export const sheetTitle = "text-lg font-bold text-[var(--color-foreground)]";
export const sheetClose =
  "flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[var(--color-border)] bg-[var(--color-card)] text-[var(--color-muted-foreground)] shadow-sm transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-400";
export const sheetHint = "text-xs leading-relaxed text-[var(--color-muted-foreground)]";
export const sheetAccent = "font-semibold text-indigo-600";
export const sheetLabel = "mb-1 block text-xs font-semibold text-[var(--color-muted-foreground)]";
export const sheetInput =
  "w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-muted)]/60 px-3 py-2.5 text-[var(--color-foreground)] outline-none transition placeholder:text-slate-400 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/20";
export const sheetSelect = sheetInput;
export const sheetSubmit =
  "w-full rounded-full bg-gradient-to-r from-indigo-600 via-violet-600 to-violet-700 py-3 text-sm font-bold text-white shadow-[0_8px_24px_rgba(79,70,229,0.28)] transition active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-55";
export const sheetInfo =
  "rounded-xl border border-indigo-100 bg-indigo-50/90 px-3 py-2.5 text-sm text-[var(--color-foreground)]";
export const sheetError = "text-sm font-medium text-rose-600";
export const sheetIconWrap =
  "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-sm";
export const sheetSegmentBase = "flex-1 rounded-xl py-2.5 text-sm font-bold uppercase tracking-wide transition";
export const sheetSegmentOn = `${sheetSegmentBase} bg-indigo-600 text-white shadow-sm`;
export const sheetSegmentOff = `${sheetSegmentBase} bg-[var(--color-muted)] text-[var(--color-muted-foreground)]`;
export const sheetGhostBtn =
  "shrink-0 rounded-xl border border-indigo-200 bg-white px-3 py-2.5 text-xs font-bold text-indigo-600";
export const sheetCheckboxLabel = "text-sm text-[var(--color-foreground)]";
export const sheetCheckboxSub = "mt-0.5 block text-xs text-[var(--color-muted-foreground)]";