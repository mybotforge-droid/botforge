import { NextResponse } from "next/server";
import { getHqSession } from "@/lib/hq/auth";
import {
  addSupportReply,
  getTicketForHq,
  uploadSupportAttachment,
} from "@/lib/support-tickets";
import { clampText } from "@/lib/security/input";

type Ctx = { params: Promise<{ id: string }> };

export async function POST(req: Request, ctx: Ctx) {
  const session = await getHqSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id: ticketId } = await ctx.params;

  try {
    const form = await req.formData();
    const body = clampText(String(form.get("body") ?? ""), 4000);
    const file = form.get("image");

    const ticket = await getTicketForHq(ticketId);
    if (!ticket) return NextResponse.json({ error: "Not found" }, { status: 404 });

    let imagePath: string | null = null;
    if (file instanceof File && file.size > 0) {
      imagePath = await uploadSupportAttachment(ticket.memberUserId, ticketId, file);
    }

    await addSupportReply({
      staffUserId: session.user.id,
      ticketId,
      body,
      imagePath,
    });

    const updated = await getTicketForHq(ticketId);
    return NextResponse.json({ ticket: updated });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Failed";
    if (msg === "ticket_closed" || msg === "message_required" || msg === "invalid_image") {
      return NextResponse.json({ error: msg }, { status: 400 });
    }
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}