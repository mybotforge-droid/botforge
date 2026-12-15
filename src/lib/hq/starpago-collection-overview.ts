import { createAdminClient } from "@/lib/supabase/admin";
import { daysAgoIso, manilaDay } from "@/lib/hq/format";

export type StarpagoCollectionOverview = {
  /** Manila calendar day these stats apply to (YYYY-MM-DD). */
  day: string;
  collectionAmount: number;
  collectionCount: number;
  /** Paid orders created today ÷ all orders created today (0–100). */
  paymentRate: number;
  ordersCreatedToday: number;
};

export async function loadStarpagoCollectionOverview(nowMs = Date.now()): Promise<StarpagoCollectionOverview> {
  const day = manilaDay(new Date(nowMs));
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("starpago_deposits")
    .select("amount, status, created_at, paid_at")
    .gte("created_at", daysAgoIso(2, nowMs))
    .limit(20000);

  if (error) throw new Error(error.message);

  const createdToday = (data ?? []).filter((r) => manilaDay(r.created_at) === day);
  const paidToday = (data ?? []).filter(
    (r) => r.status === "paid" && r.paid_at && manilaDay(r.paid_at) === day,
  );

  const collectionAmount = paidToday.reduce((s, r) => s + Number(r.amount), 0);
  const collectionCount = paidToday.length;
  const paidAmongCreatedToday = createdToday.filter((r) => r.status === "paid").length;
  const paymentRate =
    createdToday.length > 0 ? Math.round((paidAmongCreatedToday / createdToday.length) * 1000) / 10 : 0;

  return {
    day,
    collectionAmount,
    collectionCount,
    paymentRate,
    ordersCreatedToday: createdToday.length,
  };
}