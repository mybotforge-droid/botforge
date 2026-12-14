"use client";

import { useCallback, useEffect, useState } from "react";
import type { BotCardModel } from "@/components/user-bots/BotCard";
import { MyBotsPhysicsSection } from "@/components/user-bots/MyBotsPhysicsSection";

export function HomeMyBotsSection() {
  const [bots, setBots] = useState<BotCardModel[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/member/user-bots");
      if (!res.ok) return;
      const data = (await res.json()) as { bots?: BotCardModel[] };
      setBots(data.bots ?? []);
    } catch {
      setBots([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <MyBotsPhysicsSection
      variant="home"
      bots={bots}
      loading={loading}
    />
  );
}