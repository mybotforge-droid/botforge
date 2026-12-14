import { NextResponse } from "next/server";

/** Legacy PayMongo payouts are disabled; StarPago handles cash-out. */
export async function POST() {
  return NextResponse.json(
    { ok: false, deprecated: true, message: "PayMongo payout callbacks are no longer processed." },
    { status: 410 },
  );
}