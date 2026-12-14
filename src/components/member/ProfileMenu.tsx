"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  ChevronRight,
  Loader2,
  LogOut,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { BRAND_COLORS } from "@/lib/branding";
import { cn } from "@/lib/utils";

const FORGE_AVATAR = "/assets/Glowing%20Neon%20Robot%20Avatar.png";

type Me = {
  name: string;
  email: string;
  avatarUrl: string | null;
  isStaff: boolean;
};

type MenuItem = {
  href: string;
  label: string;
  sub: string;
  icon: typeof Sparkles;
};

/** Header avatar — Botforge account menu (not legacy gradient-tile pattern). */
export function ProfileMenu() {
  const router = useRouter();
  const rootRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [me, setMe] = useState<Me | null>(null);
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(async ({ data: { user } }) => {
      if (!user) return;
      const { data } = await supabase
        .from("profiles")
        .select("display_name, avatar_url")
        .eq("id", user.id)
        .maybeSingle();
      const role = user.app_metadata?.role;
      setMe({
        name: data?.display_name || "Member",
        email: user.email ?? "",
        avatarUrl: data?.avatar_url ?? null,
        isStaff: role === "hq" || role === "super_admin",
      });
    });
  }, []);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  async function signOut() {
    setSigningOut(true);
    await createClient().auth.signOut();
    router.push("/login");
    router.refresh();
  }

  const items: MenuItem[] = [
    {
      href: "/profile",
      label: "Profile & settings",
      sub: "Wallet, invite code, security",
      icon: Sparkles,
    },
    ...(me?.isStaff
      ? [
          {
            href: "/hq",
            label: "HQ console",
            sub: "Staff operations",
            icon: ShieldCheck,
          } satisfies MenuItem,
        ]
      : []),
  ];

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Account menu"
        onClick={() => setOpen((v) => !v)}
        className={cn(
          "relative flex h-10 w-10 cursor-pointer items-center justify-center overflow-hidden rounded-full transition active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--color-ring)]",
          open
            ? "ring-2 ring-[var(--brand-indigo)] ring-offset-2 ring-offset-[var(--color-background)]"
            : "ring-1 ring-indigo-200/90 shadow-[0_0_0_1px_rgba(79,70,229,0.12),0_4px_14px_rgba(79,70,229,0.15)]",
        )}
      >
        {me?.avatarUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- Supabase public avatar
          <img src={me.avatarUrl} alt="" className="h-full w-full object-cover" />
        ) : (
          <Image
            src={FORGE_AVATAR}
            alt=""
            width={40}
            height={40}
            className="h-full w-full object-cover"
          />
        )}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            role="menu"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            className="absolute right-0 top-full z-50 mt-2.5 w-[17.5rem] origin-top-right overflow-hidden rounded-3xl border border-indigo-100/90 bg-[var(--color-card)] shadow-[0_20px_50px_rgba(79,70,229,0.14),0_8px_24px_rgba(15,23,42,0.08)]"
          >
            <div
              className="relative overflow-hidden px-4 pb-4 pt-4"
              style={{
                background: `linear-gradient(145deg, ${BRAND_COLORS.blue}18 0%, ${BRAND_COLORS.indigo}22 45%, ${BRAND_COLORS.violet}14 100%)`,
              }}
            >
              <div
                className="pointer-events-none absolute -right-8 -top-10 h-28 w-28 rounded-full opacity-40 blur-2xl"
                style={{ background: BRAND_COLORS.magenta }}
                aria-hidden
              />
              <div className="relative flex items-center gap-3">
                <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-2xl bg-white shadow-[0_4px_16px_rgba(79,70,229,0.2)] ring-1 ring-white/80">
                  {me?.avatarUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={me.avatarUrl}
                      alt=""
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <Image
                      src={FORGE_AVATAR}
                      alt=""
                      width={48}
                      height={48}
                      className="h-full w-full object-cover"
                    />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-extrabold tracking-tight text-[var(--color-foreground)]">
                    {me?.name ?? "…"}
                  </p>
                  <p className="truncate text-[11px] text-[var(--color-muted-foreground)]">
                    {me?.email ?? ""}
                  </p>
                  <span className="mt-1.5 inline-flex rounded-full bg-white/80 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-indigo-700 ring-1 ring-indigo-100">
                    Botforge member
                  </span>
                </div>
              </div>
            </div>

            <div className="space-y-1.5 px-2 pb-2 pt-1">
              {items.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    role="menuitem"
                    onClick={() => setOpen(false)}
                    className="group flex cursor-pointer items-center gap-3 rounded-2xl border border-transparent px-2.5 py-2.5 transition hover:border-indigo-100 hover:bg-indigo-50/60"
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-indigo-600 shadow-sm ring-1 ring-slate-200/80 transition group-hover:ring-indigo-200">
                      <Icon className="h-[18px] w-[18px]" strokeWidth={2.1} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold text-[var(--color-foreground)]">
                        {item.label}
                      </span>
                      <span className="block truncate text-[11px] text-[var(--color-muted-foreground)]">
                        {item.sub}
                      </span>
                    </span>
                    <ChevronRight
                      className="h-4 w-4 shrink-0 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-indigo-400"
                      aria-hidden
                    />
                  </Link>
                );
              })}
            </div>

            <div className="border-t border-slate-100 bg-slate-50/80 px-2 py-2">
              <button
                type="button"
                role="menuitem"
                onClick={signOut}
                disabled={signingOut}
                className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl px-3 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-white hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {signingOut ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                ) : (
                  <LogOut className="h-4 w-4" strokeWidth={2.1} aria-hidden />
                )}
                {signingOut ? "Signing out…" : "Sign out"}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}