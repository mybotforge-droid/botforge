import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { syncMemberStarpagoDeposits } from "@/lib/starpago-deposit";
import { isUuid } from "@/lib/security/input";

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let focusDepositId: string | undefined;
  try {
    const body = (await request.json().catch(() => ({}))) as {
      depositId?: string;
    };
    const id = body.depositId?.trim();
    if (id && isUuid(id)) focusDepositId = id;
  } catch {
    /* empty body ok */
  }

  await syncMemberStarpagoDeposits(user.id, focusDepositId);
  return NextResponse.json({ ok: true });
}