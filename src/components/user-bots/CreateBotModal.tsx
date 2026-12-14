"use client";

import Image from "next/image";
import {
  CalendarDays,
  Check,
  ChevronLeft,
  Coins,
  Plus,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  PHONE_SHELL_ID,
} from "@/components/member/SlideSheet";
import { SheetCloseButton } from "@/components/member/SheetCloseButton";
import { AlertDialog } from "@/components/member/AlertDialog";
import { formatPhp } from "@/lib/format";
import { estimated90DaysFromDaily } from "@/lib/user-bots/money";
import {
  BOT_NAME_MAX,
  BOT_NAME_MIN,
  validateBotName,
} from "@/lib/user-bots/names";
import { iconForBotType } from "@/lib/user-bots/catalog";
import { BotTypePicker } from "@/components/user-bots/BotTypePicker";
import {
  BOT_FORGE_PHASES,
  BOT_FORGE_STEPS,
  BotForgingProgress,
} from "@/components/user-bots/BotForgingProgress";
import type {
  CatalogAvatar,
  CatalogBotType,
} from "@/lib/user-bots/queries";
import { cn } from "@/lib/utils";

type CatalogState = { types: CatalogBotType[]; avatars: CatalogAvatar[] };

class ForgeCancelledError extends Error {
  constructor() {
    super("forge_cancelled");
    this.name = "ForgeCancelledError";
  }
}

function delayMs(ms: number, signal: AbortSignal): Promise<void> {
  if (signal.aborted) return Promise.reject(new ForgeCancelledError());
  return new Promise((resolve, reject) => {
    const timer = window.setTimeout(() => {
      signal.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    function onAbort() {
      window.clearTimeout(timer);
      signal.removeEventListener("abort", onAbort);
      reject(new ForgeCancelledError());
    }
    signal.addEventListener("abort", onAbort);
  });
}

type Props = {
  open: boolean;
  onClose: () => void;
  catalog: CatalogState;
  onCatalogRefresh?: (catalog: CatalogState) => void;
  onCreated: () => void;
};

const STEPS = [
  { n: 1 as const, title: "Choose avatar", subtitle: "Pick a look for your bot." },
  { n: 2 as const, title: "Name your bot", subtitle: "This name is unique to your account." },
  { n: 3 as const, title: "Bot Agent skills", subtitle: "Select skills and review pricing." },
];

function CreateBotForm({
  catalog,
  onClose,
  onCreated,
  onCatalogRefresh,
  open,
  onForgingChange,
}: Omit<Props, "open"> & {
  open: boolean;
  onForgingChange?: (forging: boolean) => void;
}) {
  const [botName, setBotName] = useState("");
  const [avatarId, setAvatarId] = useState<string | null>(null);
  const [typeId, setTypeId] = useState<string>("");
  const [nameStatus, setNameStatus] = useState<
    "idle" | "checking" | "available" | "duplicate" | "invalid"
  >("idle");
  const [submitting, setSubmitting] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successOpen, setSuccessOpen] = useState(false);
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [forgingOpen, setForgingOpen] = useState(false);
  const [forgeCurrent, setForgeCurrent] = useState(0);
  const [forgeStepProgress, setForgeStepProgress] = useState(0);
  const clientRequestId = useRef(crypto.randomUUID());
  const forgeAbortRef = useRef<AbortController | null>(null);
  const typeSelectId = useId();

  useEffect(() => {
    onForgingChange?.(forgingOpen);
  }, [forgingOpen, onForgingChange]);

  useEffect(() => {
    if (open) return;
    forgeAbortRef.current?.abort();
  }, [open]);

  const stepMeta = STEPS[step - 1];

  const selectedType = useMemo(
    () => catalog.types.find((t) => t.id === typeId) ?? null,
    [catalog.types, typeId],
  );

  const selectedAvatar = useMemo(
    () => catalog.avatars.find((a) => a.id === avatarId) ?? null,
    [catalog.avatars, avatarId],
  );

  useEffect(() => {
    if (!open) {
      setStep(1);
      return;
    }
    if (catalog.types.length > 0 && catalog.avatars.length > 0) return;
    void (async () => {
      try {
        const res = await fetch("/api/member/user-bots?catalog=1");
        if (!res.ok) return;
        const data = (await res.json()) as { catalog?: CatalogState };
        if (data.catalog) onCatalogRefresh?.(data.catalog);
      } catch {
        /* ignore */
      }
    })();
  }, [open, catalog.avatars.length, catalog.types.length, onCatalogRefresh]);

  useEffect(() => {
    const trimmed = botName.trim();
    const v = validateBotName(botName);
    if (!trimmed) {
      setNameStatus("idle");
      return;
    }
    if (!v.ok) {
      setNameStatus("invalid");
      return;
    }

    setNameStatus("checking");
    const t = window.setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/member/user-bots/name-available?name=${encodeURIComponent(trimmed)}`,
        );
        const data = (await res.json()) as { available: boolean };
        setNameStatus(data.available ? "available" : "duplicate");
      } catch {
        setNameStatus("idle");
      }
    }, 400);

    return () => window.clearTimeout(t);
  }, [botName]);

  const canAdvanceStep1 = !!avatarId;
  const canAdvanceStep2 =
    validateBotName(botName).ok && nameStatus === "available";
  const formValid =
    canAdvanceStep2 && !!avatarId && !!typeId && !submitting;

  const estimated90 = selectedType
    ? estimated90DaysFromDaily(selectedType.dailyEarnings)
    : 0;

  const resetForgeProgress = useCallback(() => {
    setForgeCurrent(0);
    setForgeStepProgress(0);
  }, []);

  const playForgeAnimation = useCallback(async (signal: AbortSignal) => {
    const tickMs = 100;
    for (let i = 0; i < BOT_FORGE_PHASES.length; i++) {
      if (signal.aborted) throw new ForgeCancelledError();
      const { durationMs } = BOT_FORGE_PHASES[i];
      setForgeCurrent(i);
      setForgeStepProgress(0);
      const started = performance.now();
      while (true) {
        if (signal.aborted) throw new ForgeCancelledError();
        const elapsed = performance.now() - started;
        const progress = Math.min(1, elapsed / durationMs);
        setForgeStepProgress(progress);
        if (progress >= 1) break;
        await delayMs(tickMs, signal);
      }
    }
    if (signal.aborted) throw new ForgeCancelledError();
    const completeIndex = BOT_FORGE_PHASES.length;
    setForgeCurrent(completeIndex);
    setForgeStepProgress(1);
    await delayMs(700, signal);
    setForgeCurrent(BOT_FORGE_STEPS.length);
  }, []);

  const runPurchase = useCallback(async () => {
    if (!formValid || !avatarId) return;
    setConfirmOpen(false);
    setForgingOpen(true);
    resetForgeProgress();
    setSubmitting(true);
    setError(null);

    const ac = new AbortController();
    forgeAbortRef.current = ac;

    try {
      await playForgeAnimation(ac.signal);

      const res = await fetch("/api/member/user-bots", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          botName: botName.trim(),
          botTypeId: typeId,
          avatarId,
          clientRequestId: clientRequestId.current,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        setError(data.error ?? "Purchase failed");
        return;
      }

      setSuccessOpen(true);
      onCreated();
    } catch (e) {
      if (e instanceof ForgeCancelledError || ac.signal.aborted) {
        setError("Bot forge cancelled.");
        clientRequestId.current = crypto.randomUUID();
        resetForgeProgress();
      } else {
        setError("Purchase failed. Try again.");
      }
    } finally {
      forgeAbortRef.current = null;
      setForgingOpen(false);
      setSubmitting(false);
    }
  }, [
    avatarId,
    botName,
    formValid,
    onCreated,
    playForgeAnimation,
    resetForgeProgress,
    typeId,
  ]);

  const TypeIcon = selectedType
    ? iconForBotType(selectedType.icon)
    : Sparkles;

  return (
  <>
    <div className="flex max-h-[min(92dvh,720px)] min-h-0 w-full flex-col overflow-hidden">
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative flex shrink-0 items-start justify-between gap-3 border-b border-[var(--mybots-border)] px-4 pb-3 pt-4 pr-11 sm:pr-12"
      >
        <motion.div
          initial={{ scale: 0.92 }}
          animate={{ scale: 1 }}
          className="relative h-12 w-12 shrink-0"
        >
          <Image
            src="/assets/Glowing Neon Robot Avatar.png"
            alt=""
            fill
            className="object-contain"
            sizes="48px"
          />
        </motion.div>
        <div className="min-w-0 flex-1">
          <h2
            id="create-bot-title"
            className="text-lg font-bold text-[var(--mybots-text)]"
          >
            {forgingOpen ? "Forging your bot" : stepMeta.title}
          </h2>
          <p className="mt-0.5 text-sm text-[var(--mybots-muted)]">
            {forgingOpen
              ? "Training and deployment can take up to a minute."
              : stepMeta.subtitle}
          </p>
          {!forgingOpen ? (
            <>
              <div className="mt-3 flex items-center gap-2" aria-hidden>
                {STEPS.map((s) => (
                  <span
                    key={s.n}
                    className={cn(
                      "h-1.5 flex-1 rounded-full transition-colors",
                      s.n <= step ? "bg-violet-500" : "bg-[var(--mybots-border)]",
                    )}
                  />
                ))}
              </div>
              <p className="mt-1.5 text-[10px] font-semibold uppercase tracking-wide text-[var(--mybots-muted)]">
                Step {step} of 3
              </p>
            </>
          ) : null}
        </div>
        <div className="absolute right-3 top-3">
          {!forgingOpen ? <SheetCloseButton onClick={onClose} /> : null}
        </div>
      </motion.div>

      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
        {forgingOpen ? (
          <BotForgingProgress
            current={forgeCurrent}
            stepProgress={forgeStepProgress}
            avatarUrl={selectedAvatar?.imageUrl}
            avatarName={selectedAvatar?.name}
          />
        ) : null}
        {!forgingOpen ? (
        <AnimatePresence mode="wait">
          {step === 1 ? (
            <motion.div
              key="step-1"
              initial={{ opacity: 0, x: 12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -12 }}
              transition={{ duration: 0.2 }}
            >
              {catalog.avatars.length === 0 ? (
                <p className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-sm text-amber-900">
                  Avatars are unavailable. Apply the latest database migration, then
                  refresh.
                </p>
              ) : (
                <motion.div
                  className="grid grid-cols-4 gap-2 sm:grid-cols-5 sm:gap-2.5"
                  initial="hidden"
                  animate="show"
                  variants={{
                    hidden: { opacity: 0 },
                    show: { opacity: 1, transition: { staggerChildren: 0.03 } },
                  }}
                >
                  {catalog.avatars.map((a) => {
                    const selected = avatarId === a.id;
                    return (
                      <motion.button
                        key={a.id}
                        type="button"
                        variants={{
                          hidden: { opacity: 0, scale: 0.92 },
                          show: { opacity: 1, scale: 1 },
                        }}
                        onClick={() => setAvatarId(a.id)}
                        className={cn(
                          "relative aspect-square overflow-hidden rounded-xl border-2 bg-white p-1 transition",
                          selected
                            ? "border-violet-500 shadow-[0_0_0_3px_rgba(139,36,245,0.15)]"
                            : "border-[var(--mybots-border)]",
                        )}
                      >
                        <Image
                          src={a.imageUrl}
                          alt={a.name}
                          fill
                          className="object-contain p-0.5"
                          sizes="72px"
                        />
                        {selected ? (
                          <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-violet-600 text-white shadow">
                            <Check className="h-3 w-3" strokeWidth={3} />
                          </span>
                        ) : null}
                      </motion.button>
                    );
                  })}
                </motion.div>
              )}
            </motion.div>
          ) : null}

          {step === 2 ? (
            <motion.div
              key="step-2"
              initial={{ opacity: 0, x: 12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -12 }}
              transition={{ duration: 0.2 }}
              className="space-y-4"
            >
              {selectedAvatar ? (
                <div className="flex flex-col items-center gap-2">
                  <div className="relative h-24 w-24 overflow-hidden rounded-2xl border-2 border-violet-200 bg-white p-2">
                    <Image
                      src={selectedAvatar.imageUrl}
                      alt={selectedAvatar.name}
                      fill
                      className="object-contain"
                      sizes="96px"
                    />
                  </div>
                  <p className="text-xs font-medium text-[var(--mybots-muted)]">
                    {selectedAvatar.name}
                  </p>
                </div>
              ) : null}
              <label className="block">
                <span className="text-sm font-semibold text-[var(--mybots-text)]">
                  Bot name <span className="text-rose-500">*</span>
                </span>
                <input
                  value={botName}
                  onChange={(e) => setBotName(e.target.value)}
                  placeholder="Enter your bot name"
                  maxLength={BOT_NAME_MAX}
                  autoFocus
                  className="mt-2 w-full rounded-xl border border-[var(--mybots-border)] bg-white px-3 py-2.5 text-sm outline-none ring-violet-400 focus:ring-2"
                />
              </label>
              {nameStatus === "checking" ? (
                <p className="text-xs text-[var(--mybots-muted)]">Checking name…</p>
              ) : null}
              {nameStatus === "available" ? (
                <p className="flex items-center gap-1 text-xs text-[var(--mybots-success)]">
                  <Check className="h-3.5 w-3.5" />
                  Bot name is available.
                </p>
              ) : null}
              {nameStatus === "duplicate" ? (
                <p className="text-xs text-rose-600">
                  You already have a bot with this name.
                </p>
              ) : null}
              {nameStatus === "invalid" && botName.trim() ? (
                <p className="text-xs text-rose-600">
                  Use {BOT_NAME_MIN}–{BOT_NAME_MAX} characters.
                </p>
              ) : null}
            </motion.div>
          ) : null}

          {step === 3 ? (
            <motion.div
              key="step-3"
              initial={{ opacity: 0, x: 12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -12 }}
              transition={{ duration: 0.2 }}
              className="space-y-4"
            >
              <label
                htmlFor={typeSelectId}
                className="text-sm font-semibold text-[var(--mybots-text)]"
              >
                Bot Agent skills <span className="text-rose-500">*</span>
              </label>
              <BotTypePicker
                id={typeSelectId}
                types={catalog.types}
                value={typeId}
                onChange={setTypeId}
              />
            </motion.div>
          ) : null}
        </AnimatePresence>
        ) : null}

        {!forgingOpen && step === 3 && selectedType ? (
          <motion.div
            layout
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-4 rounded-2xl border border-violet-100 bg-[var(--mybots-accent-panel)] p-4"
          >
            <motion.div
              className="flex gap-3"
              key={selectedType.id}
              initial={{ opacity: 0, x: 6 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.22 }}
            >
              <motion.div
                className="relative h-16 w-16 shrink-0 overflow-hidden rounded-2xl border border-white bg-white p-1"
                initial={{ scale: 0.95 }}
                animate={{ scale: 1 }}
              >
                {selectedAvatar ? (
                  <Image
                    src={selectedAvatar.imageUrl}
                    alt=""
                    fill
                    className="object-contain"
                    sizes="64px"
                  />
                ) : null}
              </motion.div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <TypeIcon className="h-4 w-4 text-violet-600" />
                  <h3 className="font-bold text-[var(--mybots-text)]">
                    {selectedType.name}
                  </h3>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-[var(--mybots-muted)]">
                  {selectedType.description}
                </p>
              </div>
            </motion.div>
            <ul className="mt-3 list-inside list-disc text-xs text-[var(--mybots-muted)]">
              {selectedType.skills.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
            <div className="mt-4 grid grid-cols-3 gap-2 border-t border-violet-100/80 pt-3 text-center text-[11px]">
              <motion.div layout>
                <Coins className="mx-auto h-4 w-4 text-violet-600" />
                <p className="mt-1 text-[var(--mybots-muted)]">Bot Cost</p>
                <p className="font-bold">{formatPhp(selectedType.price)}</p>
              </motion.div>
              <motion.div layout>
                <TrendingUp className="mx-auto h-4 w-4 text-[var(--mybots-success)]" />
                <p className="mt-1 text-[var(--mybots-muted)]">Daily Earnings</p>
                <p className="font-bold text-[var(--mybots-success)]">
                  {formatPhp(selectedType.dailyEarnings)}
                </p>
              </motion.div>
              <motion.div layout>
                <CalendarDays className="mx-auto h-4 w-4 text-violet-600" />
                <p className="mt-1 text-[var(--mybots-muted)]">Duration</p>
                <p className="font-bold">{selectedType.durationDays} Days</p>
              </motion.div>
            </div>
            <p className="mt-3 text-center text-xs text-[var(--mybots-muted)]">
              Estimated Earnings (90 Days):{" "}
              <span className="font-bold text-[var(--mybots-text)]">
                {formatPhp(estimated90)}
              </span>
            </p>
          </motion.div>
        ) : null}

        {error ? (
          <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
            {error}
          </p>
        ) : null}
      </div>

      {!forgingOpen ? (
      <motion.div
        className="sheet-safe-bottom flex shrink-0 gap-2 border-t border-[var(--mybots-border)] bg-white p-4"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.12 }}
      >
        {step > 1 ? (
          <button
            type="button"
            onClick={() => setStep((s) => (s > 1 ? ((s - 1) as 1 | 2 | 3) : s))}
            className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl border border-[var(--mybots-border)] py-3 text-sm font-semibold text-[var(--mybots-muted)]"
          >
            <ChevronLeft className="h-4 w-4" />
            Back
          </button>
        ) : (
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-xl border border-[var(--mybots-border)] py-3 text-sm font-semibold text-[var(--mybots-muted)]"
          >
            Cancel
          </button>
        )}
        {step < 3 ? (
          <button
            type="button"
            disabled={step === 1 ? !canAdvanceStep1 : !canAdvanceStep2}
            onClick={() =>
              setStep((s) => (s < 3 ? ((s + 1) as 1 | 2 | 3) : s))
            }
            className="flex flex-[1.4] items-center justify-center rounded-xl bg-brand-gradient py-3 text-sm font-bold text-white shadow-lg disabled:opacity-50"
          >
            Next
          </button>
        ) : (
          <button
            type="button"
            disabled={!formValid}
            onClick={() => setConfirmOpen(true)}
            className="flex flex-[1.4] items-center justify-center gap-1 rounded-xl bg-brand-gradient py-3 text-sm font-bold text-white shadow-lg disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            Forge Bot
            {selectedType ? ` (${formatPhp(selectedType.price)})` : ""}
          </button>
        )}
      </motion.div>
      ) : null}
    </div>

    <AlertDialog
      open={confirmOpen}
      onClose={() => setConfirmOpen(false)}
      title="Confirm purchase"
      message={
        selectedType
          ? `Pay ${formatPhp(selectedType.price)}? This comes from your wallet balance.`
          : undefined
      }
      tone="info"
      action={{
        label: submitting ? "Processing…" : "Confirm",
        onClick: () => void runPurchase(),
      }}
      secondary={{
        label: "Cancel",
        onClick: () => setConfirmOpen(false),
      }}
    />

    <AlertDialog
      open={error != null && !forgingOpen}
      onClose={() => setError(null)}
      title={error === "Bot forge cancelled." ? "Forge cancelled" : "Could not forge bot"}
      message={error ?? undefined}
      tone={error === "Bot forge cancelled." ? "info" : "error"}
    />

    <AlertDialog
      open={successOpen}
      onClose={() => {
        setSuccessOpen(false);
        setBotName("");
        setTypeId("");
        setAvatarId(null);
        setStep(1);
        setForgingOpen(false);
        setForgeCurrent(0);
        setForgeStepProgress(0);
        clientRequestId.current = crypto.randomUUID();
        onClose();
      }}
      title="Bot created"
      message="Your bot is ready. You can manage it from My Bots."
      tone="success"
    />
  </>
);
}

export function CreateBotModal({
  open,
  onClose,
  catalog,
  onCatalogRefresh,
  onCreated,
}: Props) {
  const [shell, setShell] = useState<HTMLElement | null>(null);
  const [isForging, setIsForging] = useState(false);

  useLayoutEffect(() => {
    setShell(document.getElementById(PHONE_SHELL_ID));
  }, []);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  const overlay = (
    <AnimatePresence>
      {open ? (
        <motion.div
          className="absolute inset-0 z-[80] flex items-center justify-center overflow-y-auto p-3 sm:p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <motion.button
            type="button"
            aria-label="Close"
            className="absolute inset-0 bg-[#17233d]/45 backdrop-blur-[1px]"
            onClick={() => {
              if (isForging) return;
              onClose();
            }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="create-bot-title"
            className="relative z-10 my-bots-surface my-bots-card flex w-full max-w-[760px] min-w-0 max-h-[min(92dvh,720px)] flex-col rounded-2xl sm:rounded-3xl"
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.22 }}
            onClick={(e) => e.stopPropagation()}
          >
            <CreateBotForm
              open={open}
              catalog={catalog}
              onClose={onClose}
              onCatalogRefresh={onCatalogRefresh}
              onCreated={onCreated}
              onForgingChange={setIsForging}
            />
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );

  if (!shell) return null;
  return createPortal(overlay, shell);
}