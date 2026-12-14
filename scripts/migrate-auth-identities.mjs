/**
 * Build SQL to backfill auth.identities for email users (Admin API export omits them).
 * Apply output via MCP execute_sql or psql.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const data = JSON.parse(
  readFileSync(resolve(__dirname, "migration-export/data.json"), "utf8"),
);

const lines = ["SET session_replication_role = replica;"];

for (const u of data.users) {
  if (!u.email) continue;
  const id = u.id;
  const email = u.email.replace(/'/g, "''");
  lines.push(`
INSERT INTO auth.identities (
  id, user_id, identity_data, provider, provider_id,
  last_sign_in_at, created_at, updated_at
) VALUES (
  gen_random_uuid(),
  '${id}'::uuid,
  jsonb_build_object(
    'sub', '${id}',
    'email', '${email}',
    'email_verified', true
  ),
  'email',
  '${id}',
  ${u.last_sign_in_at ? `'${u.last_sign_in_at}'::timestamptz` : "NULL"},
  '${u.created_at}'::timestamptz,
  '${u.updated_at}'::timestamptz
) ON CONFLICT DO NOTHING;`.trim());
}

lines.push("SET session_replication_role = DEFAULT;");
const sql = lines.join("\n");
const out = resolve(__dirname, "migration-export/auth-identities.sql");
writeFileSync(out, sql);
console.log(`wrote ${out} (${sql.length} bytes, ${data.users.length} users)`);
