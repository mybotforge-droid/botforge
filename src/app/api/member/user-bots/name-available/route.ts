import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isBotNameAvailable } from "@/lib/user-bots/create";

export async function GET(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const url = new URL(request.url);
  const name = url.searchParams.get("name") ?? "";
  const excludeBotId = url.searchParams.get("excludeBotId") ?? undefined;

  const result = await isBotNameAvailable(user.id, name, excludeBotId);

  return NextResponse.json({
    available: result.available,
    reason: result.reason,
  });
}