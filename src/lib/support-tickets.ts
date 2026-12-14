import { createAdminClient } from "@/lib/supabase/admin";

export const SUPPORT_ATTACHMENTS_BUCKET = "support-attachments";

export type SupportTicketStatus = "open" | "closed";
export type SupportMessageAuthor = "member" | "support";

export type SupportTicketRow = {
  id: string;
  user_id: string;
  subject: string;
  status: SupportTicketStatus;
  created_at: string;
  updated_at: string;
  closed_at: string | null;
};

export type SupportMessageRow = {
  id: string;
  ticket_id: string;
  author_role: SupportMessageAuthor;
  author_user_id: string;
  body: string;
  image_path: string | null;
  created_at: string;
};

export type SupportTicketSummary = {
  id: string;
  subject: string;
  status: SupportTicketStatus;
  createdAt: string;
  updatedAt: string;
  messageCount: number;
};

export type SupportMessageView = {
  id: string;
  authorRole: SupportMessageAuthor;
  body: string;
  imageUrl: string | null;
  createdAt: string;
};

export type SupportTicketDetail = {
  id: string;
  subject: string;
  status: SupportTicketStatus;
  createdAt: string;
  updatedAt: string;
  messages: SupportMessageView[];
};

const IMAGE_EXT = new Set(["jpg", "jpeg", "png", "webp", "gif"]);
const IMAGE_MIME = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);

export function publicSupportImageUrl(path: string | null): string | null {
  if (!path) return null;
  const admin = createAdminClient();
  const { data } = admin.storage.from(SUPPORT_ATTACHMENTS_BUCKET).getPublicUrl(path);
  return data.publicUrl;
}

export function normalizeUploadFile(file: File): { ext: string; mime: string } | null {
  const mime = (file.type || "").toLowerCase();
  if (!IMAGE_MIME.has(mime)) return null;
  if (file.size > 5 * 1024 * 1024) return null;
  const ext = mime.split("/")[1]?.replace("jpeg", "jpg") ?? "jpg";
  if (!IMAGE_EXT.has(ext)) return null;
  return { ext, mime };
}

export async function uploadSupportAttachment(
  userId: string,
  ticketId: string,
  file: File,
): Promise<string> {
  const normalized = normalizeUploadFile(file);
  if (!normalized) throw new Error("invalid_image");

  const admin = createAdminClient();
  const path = `${userId}/${ticketId}/${crypto.randomUUID()}.${normalized.ext}`;
  const bytes = Buffer.from(await file.arrayBuffer());
  const { error } = await admin.storage.from(SUPPORT_ATTACHMENTS_BUCKET).upload(path, bytes, {
    contentType: normalized.mime,
    upsert: false,
  });
  if (error) throw new Error(error.message);
  return path;
}

function mapMessages(rows: SupportMessageRow[]): SupportMessageView[] {
  return rows.map((m) => ({
    id: m.id,
    authorRole: m.author_role,
    body: m.body,
    imageUrl: publicSupportImageUrl(m.image_path),
    createdAt: m.created_at,
  }));
}

export async function listTicketsForMember(userId: string): Promise<SupportTicketSummary[]> {
  const admin = createAdminClient();
  const { data: tickets, error } = await admin
    .from("support_tickets")
    .select("id, subject, status, created_at, updated_at")
    .eq("user_id", userId)
    .order("updated_at", { ascending: false });

  if (error) throw new Error(error.message);
  if (!tickets?.length) return [];

  const ids = tickets.map((t) => t.id);
  const { data: counts } = await admin
    .from("support_ticket_messages")
    .select("ticket_id")
    .in("ticket_id", ids);

  const countBy = new Map<string, number>();
  for (const row of counts ?? []) {
    countBy.set(row.ticket_id, (countBy.get(row.ticket_id) ?? 0) + 1);
  }

  return tickets.map((t) => ({
    id: t.id,
    subject: t.subject,
    status: t.status as SupportTicketStatus,
    createdAt: t.created_at,
    updatedAt: t.updated_at,
    messageCount: countBy.get(t.id) ?? 0,
  }));
}

export async function getTicketForMember(
  userId: string,
  ticketId: string,
): Promise<SupportTicketDetail | null> {
  const admin = createAdminClient();
  const { data: ticket } = await admin
    .from("support_tickets")
    .select("id, subject, status, created_at, updated_at, user_id")
    .eq("id", ticketId)
    .maybeSingle();

  if (!ticket || ticket.user_id !== userId) return null;

  const { data: messages } = await admin
    .from("support_ticket_messages")
    .select("id, ticket_id, author_role, author_user_id, body, image_path, created_at")
    .eq("ticket_id", ticketId)
    .order("created_at", { ascending: true });

  return {
    id: ticket.id,
    subject: ticket.subject,
    status: ticket.status as SupportTicketStatus,
    createdAt: ticket.created_at,
    updatedAt: ticket.updated_at,
    messages: mapMessages((messages ?? []) as SupportMessageRow[]),
  };
}

export async function createTicketForMember(input: {
  userId: string;
  subject: string;
  body: string;
  imagePath?: string | null;
}): Promise<SupportTicketDetail> {
  const subject = input.subject.trim();
  const body = input.body.trim();
  if (subject.length < 3) throw new Error("subject_required");
  if (!body && !input.imagePath) throw new Error("message_required");

  const admin = createAdminClient();
  const { data: ticket, error: ticketErr } = await admin
    .from("support_tickets")
    .insert({
      user_id: input.userId,
      subject,
    })
    .select("id, subject, status, created_at, updated_at")
    .single();

  if (ticketErr || !ticket) throw new Error(ticketErr?.message ?? "create_failed");

  const { error: msgErr } = await admin.from("support_ticket_messages").insert({
    ticket_id: ticket.id,
    author_role: "member",
    author_user_id: input.userId,
    body,
    image_path: input.imagePath ?? null,
  });

  if (msgErr) throw new Error(msgErr.message);

  const detail = await getTicketForMember(input.userId, ticket.id);
  if (!detail) throw new Error("create_failed");
  return detail;
}

export async function addMemberMessage(input: {
  userId: string;
  ticketId: string;
  body: string;
  imagePath?: string | null;
}): Promise<SupportTicketDetail> {
  const body = input.body.trim();
  if (!body && !input.imagePath) throw new Error("message_required");

  const admin = createAdminClient();
  const { data: ticket } = await admin
    .from("support_tickets")
    .select("id, user_id, status")
    .eq("id", input.ticketId)
    .single();

  if (!ticket || ticket.user_id !== input.userId) throw new Error("not_found");
  if (ticket.status !== "open") throw new Error("ticket_closed");

  const { error } = await admin.from("support_ticket_messages").insert({
    ticket_id: input.ticketId,
    author_role: "member",
    author_user_id: input.userId,
    body,
    image_path: input.imagePath ?? null,
  });

  if (error) throw new Error(error.message);

  const detail = await getTicketForMember(input.userId, input.ticketId);
  if (!detail) throw new Error("not_found");
  return detail;
}

export type HqSupportTicketRow = SupportTicketSummary & {
  memberUserId: string;
};

export async function listTicketsForHq(): Promise<HqSupportTicketRow[]> {
  const admin = createAdminClient();
  const { data: tickets, error } = await admin
    .from("support_tickets")
    .select("id, user_id, subject, status, created_at, updated_at")
    .order("updated_at", { ascending: false })
    .limit(200);

  if (error) throw new Error(error.message);
  if (!tickets?.length) return [];

  const ids = tickets.map((t) => t.id);
  const { data: counts } = await admin
    .from("support_ticket_messages")
    .select("ticket_id")
    .in("ticket_id", ids);

  const countBy = new Map<string, number>();
  for (const row of counts ?? []) {
    countBy.set(row.ticket_id, (countBy.get(row.ticket_id) ?? 0) + 1);
  }

  return tickets.map((t) => ({
    id: t.id,
    memberUserId: t.user_id,
    subject: t.subject,
    status: t.status as SupportTicketStatus,
    createdAt: t.created_at,
    updatedAt: t.updated_at,
    messageCount: countBy.get(t.id) ?? 0,
  }));
}

export async function getTicketForHq(ticketId: string): Promise<
  (SupportTicketDetail & { memberUserId: string }) | null
> {
  const admin = createAdminClient();
  const { data: ticket } = await admin
    .from("support_tickets")
    .select("id, user_id, subject, status, created_at, updated_at")
    .eq("id", ticketId)
    .maybeSingle();

  if (!ticket) return null;

  const { data: messages } = await admin
    .from("support_ticket_messages")
    .select("id, ticket_id, author_role, author_user_id, body, image_path, created_at")
    .eq("ticket_id", ticketId)
    .order("created_at", { ascending: true });

  return {
    id: ticket.id,
    memberUserId: ticket.user_id,
    subject: ticket.subject,
    status: ticket.status as SupportTicketStatus,
    createdAt: ticket.created_at,
    updatedAt: ticket.updated_at,
    messages: mapMessages((messages ?? []) as SupportMessageRow[]),
  };
}

export async function addSupportReply(input: {
  staffUserId: string;
  ticketId: string;
  body: string;
  imagePath?: string | null;
}): Promise<void> {
  const body = input.body.trim();
  if (!body && !input.imagePath) throw new Error("message_required");

  const admin = createAdminClient();
  const { data: ticket } = await admin
    .from("support_tickets")
    .select("status")
    .eq("id", input.ticketId)
    .single();

  if (!ticket) throw new Error("not_found");
  if (ticket.status !== "open") throw new Error("ticket_closed");

  const { error } = await admin.from("support_ticket_messages").insert({
    ticket_id: input.ticketId,
    author_role: "support",
    author_user_id: input.staffUserId,
    body,
    image_path: input.imagePath ?? null,
  });

  if (error) throw new Error(error.message);
}

export async function closeTicket(ticketId: string): Promise<void> {
  const admin = createAdminClient();
  const { error } = await admin
    .from("support_tickets")
    .update({ status: "closed", closed_at: new Date().toISOString() })
    .eq("id", ticketId)
    .eq("status", "open");

  if (error) throw new Error(error.message);
}