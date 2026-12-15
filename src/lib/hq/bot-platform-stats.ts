import { createAdminClient } from "@/lib/supabase/admin";

const PAGE = 1000;
const MAX_PAGES = 50;

export type PlatformBotStats = {
  totalBots: number;
  activeBots: number;
  totalInvestment: number;
};

export async function loadPlatformBotStats(): Promise<PlatformBotStats> {
  const admin = createAdminClient();

  const [totalRes, activeRes] = await Promise.all([
    admin.from("user_bots").select("id", { count: "exact", head: true }),
    admin.from("user_bots").select("id", { count: "exact", head: true }).eq("status", "active"),
  ]);

  if (totalRes.error) throw new Error(totalRes.error.message);
  if (activeRes.error) throw new Error(activeRes.error.message);

  let totalInvestment = 0;

  for (let page = 0; page < MAX_PAGES; page++) {
    const from = page * PAGE;
    const to = from + PAGE - 1;
    const { data, error } = await admin.from("user_bots").select("purchase_price").range(from, to);
    if (error) throw new Error(error.message);
    for (const row of data ?? []) {
      totalInvestment += Number(row.purchase_price);
    }
    if (!data || data.length < PAGE) break;
  }

  return {
    totalBots: totalRes.count ?? 0,
    activeBots: activeRes.count ?? 0,
    totalInvestment,
  };
}