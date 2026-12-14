import { NextResponse } from "next/server";
import { getHqSession } from "@/lib/hq/auth";
import { listTicketsForHq } from "@/lib/support-tickets";

export async function GET() {
  const session = await getHqSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const tickets = await listTicketsForHq();
  return NextResponse.json({ tickets });
}