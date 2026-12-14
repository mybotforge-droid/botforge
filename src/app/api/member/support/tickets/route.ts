import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  createTicketForMember,
  listTicketsForMember,
  uploadSupportAttachment,
} from "@/lib/support-tickets";
import { clampText } from "@/lib/security/input";

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const tickets = await listTicketsForMember(user.id);
  return NextResponse.json({ tickets });
}

export async function POST(req: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const form = await req.formData();
    const subject = clampText(String(form.get("subject") ?? ""), 120);
    const body = clampText(String(form.get("body") ?? ""), 4000);
    const file = form.get("image");

    let imagePath: string | null = null;
    if (file instanceof File && file.size > 0) {
      const draftId = crypto.randomUUID();
      imagePath = await uploadSupportAttachment(user.id, draftId, file);
    }

    const ticket = await createTicketForMember({
      userId: user.id,
      subject,
      body,
      imagePath,
    });

    return NextResponse.json({ ticket });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Failed";
    const code =
      msg === "subject_required" || msg === "message_required" || msg === "invalid_image"
        ? 400
        : 500;
    return NextResponse.json({ error: msg }, { status: code });
  }
}