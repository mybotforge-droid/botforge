import { NextResponse } from "next/server";
import { getHqSession } from "@/lib/hq/auth";
import { loadStarpagoCollectionOverview } from "@/lib/hq/starpago-collection-overview";
import {
  StarpagoRequestError,
  getMerchantBalance,
  starpagoConfigured,
  starpagoRequestErrorMessage,
} from "@/lib/starpago";

export async function GET() {
  const session = await getHqSession();
  if (!session) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const collections = await loadStarpagoCollectionOverview();

  if (!starpagoConfigured()) {
    return NextResponse.json({
      configured: false,
      reachable: false,
      collections,
    });
  }

  try {
    const balance = await getMerchantBalance();
    return NextResponse.json({
      configured: true,
      reachable: true,
      currency: balance.currency ?? "PHP",
      payin_value: Number(balance.payinValue ?? 0),
      payout_value: Number(balance.payoutValue ?? 0),
      disable_value: Number(balance.disableValue ?? 0),
      collections,
    });
  } catch (err) {
    console.error("[hq/starpago/overview] balance fetch failed", err);
    const httpStatus = err instanceof StarpagoRequestError ? err.httpStatus : undefined;
    const cfRay = err instanceof StarpagoRequestError ? err.cfRay ?? null : null;
    return NextResponse.json({
      configured: true,
      reachable: false,
      error: starpagoRequestErrorMessage(err, "Could not load merchant balance"),
      http_status: httpStatus,
      cf_ray: cfRay,
      collections,
    });
  }
}