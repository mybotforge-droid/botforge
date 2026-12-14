import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getUserBotDetail, patchUserBot } from "@/lib/user-bots/queries";

type RouteCtx = { params: Promise<{ id: string }> };

export async function GET(_request: Request, ctx: RouteCtx) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await ctx.params;

  try {
    const detail = await getUserBotDetail(user.id, id);
    if (!detail) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    return NextResponse.json(detail);
  } catch (e) {
    const msg = e instanceof Error ? e.message : "detail_failed";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

export async function PATCH(request: Request, ctx: RouteCtx) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await ctx.params;
  const body = (await request.json()) as {
    botName?: string;
    avatarId?: string;
    status?: string;
  };

  try {
    await patchUserBot(user.id, id, body);
    const detail = await getUserBotDetail(user.id, id);
    return NextResponse.json({ ok: true, bot: detail });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "update_failed";
    if (msg === "not_found") {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    if (msg === "duplicate_name") {
      return NextResponse.json(
        { error: "You already have a bot with this name." },
        { status: 400 },
      );
    }
    if (msg === "status_locked") {
      return NextResponse.json(
        { error: "Completed bots cannot change status." },
        { status: 400 },
      );
    }
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}