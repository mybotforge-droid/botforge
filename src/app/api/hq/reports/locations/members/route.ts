import { NextResponse } from "next/server";
import { getHqSession } from "@/lib/hq/auth";
import { loadLocationMembers } from "@/lib/hq/location-report";

export async function GET(request: Request) {
  const session = await getHqSession();
  if (!session) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  if (!session.isSuper) {
    return NextResponse.json({ error: "Super admin only" }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const province = searchParams.get("province")?.trim();
  if (!province) {
    return NextResponse.json({ error: "province is required" }, { status: 400 });
  }

  const cityRaw = searchParams.get("city");
  const city =
    cityRaw === null || cityRaw === "" ? null : cityRaw.trim() || null;

  const limit = Math.min(Math.max(Number(searchParams.get("limit") ?? 50), 1), 200);
  const offset = Math.max(Number(searchParams.get("offset") ?? 0), 0);

  try {
    const report = await loadLocationMembers({ province, city, limit, offset });
    return NextResponse.json(report);
  } catch (e) {
    const message = e instanceof Error ? e.message : "Could not load members";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}