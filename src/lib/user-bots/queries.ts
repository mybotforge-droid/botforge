import { createAdminClient } from "@/lib/supabase/admin";
import { normalizeBotName, validateBotName } from "@/lib/user-bots/names";

function joinedRow<T>(value: T | T[] | null | undefined): T | null {
  if (value == null) return null;
  return Array.isArray(value) ? (value[0] ?? null) : value;
}

export type CatalogBotType = {
  id: string;
  name: string;
  slug: string;
  description: string;
  skills: string[];
  icon: string;
  price: number;
  dailyEarnings: number;
  durationDays: number;
  sortOrder: number;
};

export type CatalogAvatar = {
  id: string;
  name: string;
  imageUrl: string;
  sortOrder: number;
};

function mapType(row: {
  id: string;
  name: string;
  slug: string;
  description: string;
  skills: unknown;
  icon: string;
  price: number;
  daily_earnings: number;
  duration_days: number;
  sort_order: number;
}): CatalogBotType {
  const skills = Array.isArray(row.skills)
    ? (row.skills as string[])
    : [];
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    description: row.description,
    skills,
    icon: row.icon,
    price: Number(row.price),
    dailyEarnings: Number(row.daily_earnings),
    durationDays: row.duration_days,
    sortOrder: row.sort_order,
  };
}

export async function fetchBotCatalog(): Promise<{
  types: CatalogBotType[];
  avatars: CatalogAvatar[];
}> {
  const admin = createAdminClient();
  const [typesRes, avatarsRes] = await Promise.all([
    admin
      .from("bot_types")
      .select(
        "id,name,slug,description,skills,icon,price,daily_earnings,duration_days,sort_order",
      )
      .eq("is_active", true)
      .order("sort_order"),
    admin
      .from("bot_avatars")
      .select("id,name,image_url,sort_order")
      .eq("is_active", true)
      .order("sort_order"),
  ]);

  if (typesRes.error) throw new Error(typesRes.error.message);
  if (avatarsRes.error) throw new Error(avatarsRes.error.message);

  return {
    types: (typesRes.data ?? []).map(mapType),
    avatars: (avatarsRes.data ?? []).map((a) => ({
      id: a.id,
      name: a.name,
      imageUrl: a.image_url,
      sortOrder: a.sort_order,
    })),
  };
}

async function accumulatedByBotIds(botIds: string[]): Promise<Map<string, number>> {
  const map = new Map<string, number>();
  if (botIds.length === 0) return map;

  const admin = createAdminClient();
  const { data, error } = await admin
    .from("earnings_transactions")
    .select("bot_id, amount")
    .in("bot_id", botIds);

  if (error) throw new Error(error.message);

  for (const row of data ?? []) {
    const id = row.bot_id;
    map.set(id, (map.get(id) ?? 0) + Number(row.amount));
  }
  return map;
}

type UserBotRow = {
  id: string;
  bot_name: string;
  status: string;
  purchase_price: number;
  daily_earnings_snapshot: number;
  duration_days_snapshot: number;
  created_at: string;
  ends_at: string;
  bot_type_id: string;
  avatar_id: string;
  bot_types:
    | { name: string; slug: string; icon: string }
    | { name: string; slug: string; icon: string }[]
    | null;
  bot_avatars:
    | { image_url: string; name: string }
    | { image_url: string; name: string }[]
    | null;
};

function mapListBot(row: UserBotRow, accumulated: number) {
  const typeJoin = joinedRow(row.bot_types);
  const avatarJoin = joinedRow(row.bot_avatars);
  return {
    id: row.id,
    botName: row.bot_name,
    status: row.status,
    purchasePrice: Number(row.purchase_price),
    dailyEarnings: Number(row.daily_earnings_snapshot),
    durationDays: row.duration_days_snapshot,
    accumulatedEarnings: accumulated,
    createdAt: row.created_at,
    endsAt: row.ends_at,
    type: {
      id: row.bot_type_id,
      name: typeJoin?.name ?? "",
      slug: typeJoin?.slug ?? "",
      icon: typeJoin?.icon ?? "bot",
    },
    avatar: {
      id: row.avatar_id,
      imageUrl: avatarJoin?.image_url ?? "",
      name: avatarJoin?.name ?? "",
    },
  };
}

export async function listUserBots(
  userId: string,
  opts: { q?: string; typeSlug?: string; status?: string } = {},
) {
  const admin = createAdminClient();
  let q = admin
    .from("user_bots")
    .select(
      `
      id,
      bot_name,
      status,
      purchase_price,
      daily_earnings_snapshot,
      duration_days_snapshot,
      created_at,
      ends_at,
      bot_type_id,
      avatar_id,
      bot_types ( name, slug, icon ),
      bot_avatars ( image_url, name )
    `,
    )
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (opts.status && opts.status !== "all") {
    q = q.eq("status", opts.status);
  }

  const { data, error } = await q;
  if (error) throw new Error(error.message);

  const allRows = (data ?? []) as unknown as UserBotRow[];
  const accMap = await accumulatedByBotIds(allRows.map((r) => r.id));
  const allBots = allRows.map((r) => mapListBot(r, accMap.get(r.id) ?? 0));

  const summary = {
    totalBots: allBots.length,
    activeBots: allBots.filter((b) => b.status === "active").length,
    totalBotCost: allBots.reduce((s, b) => s + b.purchasePrice, 0),
    totalAccumulatedEarnings: allBots.reduce(
      (s, b) => s + b.accumulatedEarnings,
      0,
    ),
  };

  let bots = allBots;

  if (opts.typeSlug) {
    bots = bots.filter((b) => b.type.slug === opts.typeSlug);
  }

  if (opts.q?.trim()) {
    const needle = opts.q.trim().toLowerCase();
    bots = bots.filter((b) => b.botName.toLowerCase().includes(needle));
  }

  return { bots, summary };
}

export async function getUserBotDetail(userId: string, botId: string) {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("user_bots")
    .select(
      `
      id,
      bot_name,
      status,
      purchase_price,
      daily_earnings_snapshot,
      duration_days_snapshot,
      created_at,
      ends_at,
      bot_type_id,
      avatar_id,
      bot_types (
        name,
        slug,
        icon,
        description,
        skills
      ),
      bot_avatars ( image_url, name )
    `,
    )
    .eq("user_id", userId)
    .eq("id", botId)
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (!data) return null;

  const accMap = await accumulatedByBotIds([botId]);
  const accumulated = accMap.get(botId) ?? 0;

  const { data: earnRows } = await admin
    .from("earnings_transactions")
    .select("id, transaction_type, amount, description, reference, created_at")
    .eq("bot_id", botId)
    .order("created_at", { ascending: false })
    .limit(20);

  const typeJoin = joinedRow(data.bot_types);
  const avatarJoin = joinedRow(data.bot_avatars);

  const skills = Array.isArray(typeJoin?.skills)
    ? (typeJoin.skills as string[])
    : [];

  return {
    id: data.id,
    botName: data.bot_name,
    status: data.status,
    purchasePrice: Number(data.purchase_price),
    dailyEarnings: Number(data.daily_earnings_snapshot),
    durationDays: data.duration_days_snapshot,
    accumulatedEarnings: accumulated,
    createdAt: data.created_at,
    endsAt: data.ends_at,
    avatarId: data.avatar_id,
    type: {
      id: data.bot_type_id,
      name: typeJoin?.name ?? "",
      slug: typeJoin?.slug ?? "",
      icon: typeJoin?.icon ?? "bot",
      description: typeJoin?.description ?? "",
      skills,
    },
    avatar: {
      imageUrl: avatarJoin?.image_url ?? "",
      name: avatarJoin?.name ?? "",
    },
    recentEarnings: (earnRows ?? []).map((e) => ({
      id: e.id,
      transactionType: e.transaction_type,
      amount: Number(e.amount),
      description: e.description,
      reference: e.reference,
      createdAt: e.created_at,
    })),
  };
}

export async function patchUserBot(
  userId: string,
  botId: string,
  patch: { botName?: string; avatarId?: string; status?: string },
) {
  const admin = createAdminClient();

  const { data: existing, error: fetchErr } = await admin
    .from("user_bots")
    .select("id, status, bot_name")
    .eq("user_id", userId)
    .eq("id", botId)
    .maybeSingle();

  if (fetchErr) throw new Error(fetchErr.message);
  if (!existing) throw new Error("not_found");

  const updates: Record<string, unknown> = { updated_at: new Date().toISOString() };

  if (patch.botName !== undefined) {
    const v = validateBotName(patch.botName);
    if (!v.ok) throw new Error(v.code);
    updates.bot_name = patch.botName.trim();
    updates.normalized_bot_name = normalizeBotName(patch.botName);
  }

  if (patch.avatarId !== undefined) {
    const { data: avatar } = await admin
      .from("bot_avatars")
      .select("id")
      .eq("id", patch.avatarId)
      .eq("is_active", true)
      .maybeSingle();
    if (!avatar) throw new Error("invalid_avatar");
    updates.avatar_id = patch.avatarId;
  }

  if (patch.status !== undefined) {
    if (existing.status === "completed" && patch.status !== "completed") {
      throw new Error("status_locked");
    }
    if (!["active", "paused", "inactive"].includes(patch.status)) {
      throw new Error("invalid_status");
    }
    updates.status = patch.status;
  }

  const { data, error } = await admin
    .from("user_bots")
    .update(updates)
    .eq("user_id", userId)
    .eq("id", botId)
    .select("id")
    .single();

  if (error) {
    if (error.code === "23505") throw new Error("duplicate_name");
    throw new Error(error.message);
  }

  return data;
}