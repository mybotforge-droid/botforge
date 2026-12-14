import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const data = JSON.parse(
  readFileSync(resolve(__dirname, "migration-export/data.json"), "utf8"),
);

function sqlLiteral(v) {
  if (v === null || v === undefined) return "NULL";
  if (typeof v === "boolean") return v ? "true" : "false";
  if (typeof v === "number") return String(v);
  if (typeof v === "object") return `'${JSON.stringify(v).replace(/'/g, "''")}'::jsonb`;
  return `'${String(v).replace(/'/g, "''")}'`;
}

function sqlTs(v) {
  if (!v) return "NULL";
  return `'${v}'::timestamptz`;
}

const lines = [];
const legacyHost = "bskdwmqkxaparczucwrr.supabase.co";
const destHost = "rlklejrzxzskcvoqqola.supabase.co";

for (const u of data.users) {
  const meta = u.user_metadata ?? {};
  const appMeta = u.app_metadata ?? {};
  lines.push(`
INSERT INTO auth.users (
  instance_id, id, aud, role, email, phone,
  email_confirmed_at, phone_confirmed_at, last_sign_in_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at, is_anonymous
) VALUES (
  '00000000-0000-0000-0000-000000000000',
  ${sqlLiteral(u.id)}::uuid,
  ${sqlLiteral(u.aud ?? "authenticated")},
  ${sqlLiteral(u.role ?? "authenticated")},
  ${sqlLiteral(u.email)},
  ${u.phone && String(u.phone).trim() ? sqlLiteral(u.phone) : "NULL"},
  ${sqlTs(u.email_confirmed_at)},
  ${sqlTs(u.phone_confirmed_at)},
  ${sqlTs(u.last_sign_in_at)},
  '${JSON.stringify(appMeta).replace(/'/g, "''")}'::jsonb,
  '${JSON.stringify(meta).replace(/'/g, "''")}'::jsonb,
  ${sqlTs(u.created_at)},
  ${sqlTs(u.updated_at)},
  ${sqlLiteral(!!u.is_anonymous)}
) ON CONFLICT (id) DO NOTHING;`.trim());

  for (const id of u.identities ?? []) {
    const ident = id;
    lines.push(`
INSERT INTO auth.identities (
  id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at
) VALUES (
  ${sqlLiteral(ident.id)}::uuid,
  ${sqlLiteral(u.id)}::uuid,
  ${sqlLiteral(ident.identity_data ?? {})},
  ${sqlLiteral(ident.provider)},
  ${sqlLiteral(String(ident.provider_id ?? ident.id))},
  ${sqlTs(ident.last_sign_in_at)},
  ${sqlTs(ident.created_at ?? u.created_at)},
  ${sqlTs(ident.updated_at ?? u.updated_at)}
) ON CONFLICT DO NOTHING;`.trim());
  }
}

const tableOrder = [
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

for (const table of tableOrder) {
  const rows = data.tables[table] ?? [];
  if (!rows.length) continue;
  if (table === "videos") {
    lines.push("DELETE FROM public.videos;");
  }
  for (const row of rows) {
    const cols = Object.keys(row);
    const vals = cols.map((c) => {
      let v = row[c];
      if (typeof v === "string" && v.includes(legacyHost)) {
        v = v.replaceAll(legacyHost, destHost);
      }
      if (v === null || v === undefined) return "NULL";
      if (typeof v === "object") return `'${JSON.stringify(v).replace(/'/g, "''")}'::jsonb`;
      if (typeof v === "boolean") return v ? "true" : "false";
      if (typeof v === "number") return String(v);
      return `'${String(v).replace(/'/g, "''")}'`;
    });
    lines.push(
      `INSERT INTO public.${table} (${cols.join(", ")}) VALUES (${vals.join(", ")}) ON CONFLICT DO NOTHING;`,
    );
  }
}

const outDir = resolve(__dirname, "migration-export");
mkdirSync(outDir, { recursive: true });
const sql = lines.join("\n");
writeFileSync(resolve(outDir, "import.sql"), sql);

const chunkSize = 400000;
let part = 0;
for (let i = 0; i < sql.length; i += chunkSize) {
  part += 1;
  writeFileSync(
    resolve(outDir, `import-part-${part}.sql`),
    sql.slice(i, i + chunkSize),
  );
}
console.log(`import.sql bytes=${sql.length} parts=${part}`);
