import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  addMemberMessage,
  uploadSupportAttachment,
} from "@/lib/support-tickets";
import { clampText } from "@/lib/security/input";

type Ctx = { params: Promise<{ id: string }> };

export async function POST(req: Request, ctx: Ctx) {
  const { id: ticketId } = await ctx.params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const form = await req.formData();
    const body = clampText(String(form.get("body") ?? ""), 4000);
    const file = form.get("image");

    let imagePath: string | null = null;
    if (file instanceof File && file.size > 0) {
      imagePath = await uploadSupportAttachment(user.id, ticketId, file);
    }

    const ticket = await addMemberMessage({
      userId: user.id,
      ticketId,
      body,
      imagePath,
    });

    return NextResponse.json({ ticket });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Failed";
    if (msg === "not_found") return NextResponse.json({ error: msg }, { status: 404 });
    if (msg === "ticket_closed" || msg === "message_required" || msg === "invalid_image") {
      return NextResponse.json({ error: msg }, { status: 400 });
    }
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}