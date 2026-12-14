/**
 * Copy public schema + auth users from legacy Supabase to destination.
 *
 * Requires in .env.local (or env):
 *   SUPABASE_SOURCE_URL, SUPABASE_SOURCE_SERVICE_ROLE_KEY
 *   SUPABASE_DEST_URL, SUPABASE_DEST_SERVICE_ROLE_KEY
 */

import { createClient } from "@supabase/supabase-js";
import { readFileSync, existsSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, "..");

function loadEnvLocal() {
  const path = resolve(root, ".env.local");
  if (!existsSync(path)) return;
  for (const line of readFileSync(path, "utf8").split(/\r?\n/)) {
    const t = line.trim();
    if (!t || t.startsWith("#")) continue;
    const i = t.indexOf("=");
    if (i <= 0) continue;
    const key = t.slice(0, i).trim();
    let val = t.slice(i + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (process.env[key] == null) process.env[key] = val;
  }
}

loadEnvLocal();

const sourceUrl =
  process.env.SUPABASE_SOURCE_URL ?? process.env.LEGACY_SUPABASE_URL;
const sourceKey =
  process.env.SUPABASE_SOURCE_SERVICE_ROLE_KEY ??
  process.env.LEGACY_SUPABASE_SERVICE_ROLE_KEY;
const destUrl = process.env.SUPABASE_DEST_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL;
const destKey =
  process.env.SUPABASE_DEST_SERVICE_ROLE_KEY ??
  process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!sourceUrl || !sourceKey || !destUrl || !destKey) {
  console.error(
    "Missing env: need source/dest Supabase URL + service role keys in .env.local",
  );
  process.exit(1);
}

const source = createClient(sourceUrl, sourceKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const dest = createClient(destUrl, destKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const TABLES = [
  "profiles",
  "wallets",
  "wallet_ledger",
  "starpago_deposits",
  "withdrawals",
  "videos",
  "ad_views",
  "daily_checkins",
  "agent_applications",
  "drama_episode_completions",
  "drama_renewals",
  "hq_audit_log",
];

async function fetchAll(table) {
  const rows = [];
  const pageSize = 500;
  let from = 0;
  for (;;) {
    const { data, error } = await source
      .from(table)
      .select("*")
      .range(from, from + pageSize - 1);
    if (error) throw new Error(`${table} read: ${error.message}`);
    if (!data?.length) break;
    rows.push(...data);
    if (data.length < pageSize) break;
    from += pageSize;
  }
  return rows;
}

async function upsertBatch(table, rows) {
  if (!rows.length) return;
  const chunk = 200;
  for (let i = 0; i < rows.length; i += chunk) {
    const slice = rows.slice(i, i + chunk);
    const { error } = await dest.from(table).upsert(slice, {
      onConflict: table === "profiles" ? "id" : undefined,
    });
    if (error) {
      // wallet_ledger / others use id PK
      const { error: err2 } = await dest.from(table).insert(slice);
      if (err2) throw new Error(`${table} write: ${err2.message}`);
    }
  }
}

async function migrateAuthUsers() {
  const users = [];
  let page = 1;
  const perPage = 200;
  for (;;) {
    const { data, error } = await source.auth.admin.listUsers({ page, perPage });
    if (error) throw new Error(`auth list: ${error.message}`);
    users.push(...data.users);
    if (data.users.length < perPage) break;
    page += 1;
  }

  console.log(`auth users to migrate: ${users.length}`);

  for (const u of users) {
    const { data: existing } = await dest.auth.admin.getUserById(u.id);
    if (existing?.user) continue;

    const { error } = await dest.auth.admin.createUser({
      id: u.id,
      email: u.email ?? undefined,
      phone: u.phone ?? undefined,
      email_confirm: !!u.email_confirmed_at,
      phone_confirm: !!u.phone_confirmed_at,
      user_metadata: u.user_metadata ?? {},
      app_metadata: u.app_metadata ?? {},
    });
    if (error) {
      console.warn(`auth skip ${u.id} (${u.email}): ${error.message}`);
    }
  }
}

async function main() {
  console.log("Migrating auth users (passwords unchanged only if hash import supported; may need reset)...");
  await migrateAuthUsers();

  for (const table of TABLES) {
    const rows = await fetchAll(table);
    console.log(`${table}: ${rows.length} rows`);
    await upsertBatch(table, rows);
  }

  console.log("Public tables done.");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
