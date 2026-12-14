"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Clock, KeyRound, Loader2, Lock, LogOut, Shield } from "lucide-react";
import { SubPageHeader } from "@/components/member/SubPageHeader";
import { AuthField } from "@/components/auth/AuthField";
import { AlertDialog } from "@/components/member/AlertDialog";
import { createClient } from "@/lib/supabase/client";
import { formatDateManila } from "@/lib/format";

const MIN_PASSWORD = 8;

export function SecurityView() {
  const router = useRouter();
  const [email, setEmail] = useState<string | null>(null);
  const [lastSignIn, setLastSignIn] = useState<string | null>(null);
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [confirmSignOut, setConfirmSignOut] = useState(false);

  useEffect(() => {
    createClient()
      .auth.getUser()
      .then(({ data: { user } }) => {
        setEmail(user?.email ?? null);
        setLastSignIn(user?.last_sign_in_at ?? null);
      });
  }, []);

  async function changePassword(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (next.length < MIN_PASSWORD) {
      setError(`New password must be at least ${MIN_PASSWORD} characters.`);
      return;
    }
    if (next !== confirm) {
      setError("New passwords don't match.");
      return;
    }
    if (next === current) {
      setError("Choose a password different from your current one.");
      return;
    }
    if (!email) return;

    setLoading(true);
    const supabase = createClient();
    const { error: authErr } = await supabase.auth.signInWithPassword({
      email,
      password: current,
    });
    if (authErr) {
      setLoading(false);
      setError("Current password is incorrect.");
      return;
    }
    const { error: updErr } = await supabase.auth.updateUser({ password: next });
    setLoading(false);
    if (updErr) {
      setError(updErr.message);
      return;
    }
    setCurrent("");
    setNext("");
    setConfirm("");
    setDone(true);
  }

  async function signOutEverywhere() {
    await createClient().auth.signOut({ scope: "global" });
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="relative flex min-h-0 flex-1 flex-col bg-[var(--color-background)]">
      <SubPageHeader title="Security" />
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 pb-8">
        <motion.section
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-3xl border border-[var(--color-border)] bg-[var(--color-card)] p-4 shadow-[0_8px_30px_rgba(15,23,42,0.06)]"
        >
          <div className="mb-4 flex items-start gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-violet-100 text-violet-700">
              <Shield className="h-5 w-5" strokeWidth={2} />
            </span>
            <div>
              <h2 className="text-base font-bold text-[var(--color-foreground)]">
                Change password
              </h2>
              <p className="mt-0.5 text-sm text-[var(--color-muted-foreground)]">
                Use at least {MIN_PASSWORD} characters. We&apos;ll verify your current
                password first.
              </p>
            </div>
          </div>

          <form onSubmit={changePassword} className="flex flex-col gap-3">
            <AuthField
              id="current-password"
              label="Current password"
              type="password"
              value={current}
              onChange={setCurrent}
              required
              autoComplete="current-password"
              icon={Lock}
            />
            <AuthField
              id="new-password"
              label="New password"
              type="password"
              value={next}
              onChange={setNext}
              required
              minLength={MIN_PASSWORD}
              autoComplete="new-password"
              icon={KeyRound}
              delay={0.04}
            />
            <AuthField
              id="confirm-password"
              label="Confirm new password"
              type="password"
              value={confirm}
              onChange={setConfirm}
              required
              minLength={MIN_PASSWORD}
              autoComplete="new-password"
              icon={KeyRound}
              delay={0.08}
            />
            {error ? (
              <motion.p
                key={error}
                role="alert"
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-700"
              >
                {error}
              </motion.p>
            ) : null}
            <button
              type="submit"
              disabled={loading}
              className="mt-1 flex w-full items-center justify-center gap-2 rounded-2xl bg-violet-600 py-3.5 text-sm font-semibold text-white shadow-md transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Updating…
                </>
              ) : (
                "Update password"
              )}
            </button>
          </form>
        </motion.section>

        <motion.section
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          className="overflow-hidden rounded-3xl border border-[var(--color-border)] bg-[var(--color-card)] shadow-[0_8px_30px_rgba(15,23,42,0.06)]"
        >
          <div className="flex items-center gap-3 border-b border-[var(--color-border)] px-4 py-3.5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-100 text-sky-700">
              <Clock className="h-[18px] w-[18px]" strokeWidth={2} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium uppercase tracking-wide text-[var(--color-muted-foreground)]">
                Last sign-in
              </p>
              <p className="text-sm font-semibold text-[var(--color-foreground)]">
                {lastSignIn ? formatDateManila(lastSignIn) : "—"}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setConfirmSignOut(true)}
            className="flex w-full items-center gap-3 px-4 py-3.5 text-left transition hover:bg-rose-50/80"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-rose-700">
              <LogOut className="h-[18px] w-[18px]" strokeWidth={2} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-[var(--color-foreground)]">
                Sign out of all devices
              </p>
              <p className="mt-0.5 text-xs leading-relaxed text-[var(--color-muted-foreground)]">
                Use this if you lost a phone or think someone else has your login.
              </p>
            </div>
          </button>
        </motion.section>
      </div>

      <AlertDialog
        open={done}
        onClose={() => setDone(false)}
        tone="success"
        title="Password updated"
        message="Use your new password next time you sign in."
      />
      <AlertDialog
        open={confirmSignOut}
        onClose={() => setConfirmSignOut(false)}
        tone="warning"
        title="Sign out everywhere?"
        message="You'll be signed out on this and every other device."
        action={{ label: "Sign out all", onClick: signOutEverywhere }}
        secondary={{ label: "Cancel", onClick: () => setConfirmSignOut(false) }}
      />
    </div>
  );
}