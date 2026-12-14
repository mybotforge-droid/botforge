import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createUserBotPurchase } from "@/lib/user-bots/create";
import { fetchBotCatalog, listUserBots } from "@/lib/user-bots/queries";

export async function GET(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const url = new URL(request.url);
  const q = url.searchParams.get("q") ?? undefined;
  const typeSlug = url.searchParams.get("typeSlug") ?? undefined;
  const status = url.searchParams.get("status") ?? undefined;
  const includeCatalog = url.searchParams.get("catalog") === "1";

  const emptySummary = {
    totalBots: 0,
    activeBots: 0,
    totalBotCost: 0,
    totalAccumulatedEarnings: 0,
  };

  let botsPayload = {
    bots: [] as Awaited<ReturnType<typeof listUserBots>>["bots"],
    summary: emptySummary,
  };

  try {
    botsPayload = await listUserBots(user.id, { q, typeSlug, status });
  } catch {
    /* user_bots table may be missing until migration is applied */
  }

  if (includeCatalog) {
    try {
      const catalog = await fetchBotCatalog();
      return NextResponse.json({ ...botsPayload, catalog });
    } catch {
      return NextResponse.json({
        ...botsPayload,
        catalog: { types: [], avatars: [] },
      });
    }
  }

  return NextResponse.json(botsPayload);
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json()) as {
    botName?: string;
    botTypeId?: string;
    avatarId?: string;
    clientRequestId?: string;
  };

  if (!body.botName || !body.botTypeId || !body.avatarId) {
    return NextResponse.json({ error: "Missing fields" }, { status: 400 });
  }

  const botId = body.clientRequestId ?? crypto.randomUUID();

  try {
    const result = await createUserBotPurchase({
      userId: user.id,
      botId,
      botName: body.botName,
      botTypeId: body.botTypeId,
      avatarId: body.avatarId,
    });
    return NextResponse.json({ ok: true, botId: result.id });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "create_failed";
    if (msg.includes("insufficient_balance")) {
      return NextResponse.json(
        {
          error:
            "Insufficient wallet balance. Top up your wallet and try again.",
        },
        { status: 400 },
      );
    }
    if (msg.includes("duplicate_name")) {
      return NextResponse.json(
        { error: "You already have a bot with this name." },
        { status: 400 },
      );
    }
    if (msg.includes("invalid_bot_name")) {
      return NextResponse.json(
        { error: "Bot name must be 3–40 characters." },
        { status: 400 },
      );
    }
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}