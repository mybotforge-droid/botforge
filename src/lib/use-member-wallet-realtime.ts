"use client";

import { useEffect } from "react";
import { createClient } from "@/lib/supabase/client";

/**
 * Refetch wallet / ledger when this member receives credits (e.g. referral commissions).
 */
export function useMemberWalletRealtime(
  userId: string | null | undefined,
  onChange: () => void,
) {
  useEffect(() => {
    if (!userId) return;

    const supabase = createClient();
    const channel = supabase
      .channel(`member-wallet:${userId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "wallet_ledger",
          filter: `user_id=eq.${userId}`,
        },
        () => {
          onChange();
        },
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "wallets",
          filter: `user_id=eq.${userId}`,
        },
        () => {
          onChange();
        },
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [userId, onChange]);
}