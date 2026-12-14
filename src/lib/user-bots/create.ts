import { createAdminClient } from "@/lib/supabase/admin";
import { normalizeBotName, validateBotName } from "@/lib/user-bots/names";

export type CreateUserBotInput = {
  userId: string;
  botId: string;
  botName: string;
  botTypeId: string;
  avatarId: string;
};

export async function createUserBotPurchase(input: CreateUserBotInput) {
  const v = validateBotName(input.botName);
  if (!v.ok) {
    throw new Error(v.code);
  }

  const admin = createAdminClient();
  const { data, error } = await admin.rpc("purchase_user_bot", {
    p_user_id: input.userId,
    p_bot_id: input.botId,
    p_bot_name: input.botName.trim(),
    p_bot_type_id: input.botTypeId,
    p_avatar_id: input.avatarId,
  });

  if (error) {
    const msg = error.message ?? "create_failed";
    if (msg.includes("insufficient_balance")) throw new Error("insufficient_balance");
    if (msg.includes("duplicate_name")) throw new Error("duplicate_name");
    if (msg.includes("invalid_bot_name")) throw new Error("invalid_bot_name");
    if (msg.includes("invalid_bot_type")) throw new Error("invalid_bot_type");
    if (msg.includes("invalid_avatar")) throw new Error("invalid_avatar");
    throw new Error(msg);
  }

  const botId = data as string;
  // L1–L3 commissions are credited in purchase_user_bot (same DB transaction).
  return { id: botId };
}

export async function isBotNameAvailable(userId: string, botName: string, excludeBotId?: string) {
  const v = validateBotName(botName);
  if (!v.ok) return { available: false, reason: v.code };

  const norm = normalizeBotName(botName);
  const admin = createAdminClient();
  let q = admin
    .from("user_bots")
    .select("id")
    .eq("user_id", userId)
    .eq("normalized_bot_name", norm)
    .limit(1);

  if (excludeBotId) {
    q = q.neq("id", excludeBotId);
  }

  const { data } = await q;
  return {
    available: (data?.length ?? 0) === 0,
    reason: (data?.length ?? 0) > 0 ? "duplicate_name" : null,
  };
}