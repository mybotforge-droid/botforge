/**
 * Export auth.users password hashes from legacy Postgres for import on destination.
 * Set SUPABASE_SOURCE_DB_PASSWORD in .env.local (Dashboard → Database password).
 */
import pg from "pg";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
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

const password = process.env.SUPABASE_SOURCE_DB_PASSWORD;
const ref = "bskdwmqkxaparczucwrr";
if (!password) {
  console.error("Missing SUPABASE_SOURCE_DB_PASSWORD");
  process.exit(1);
}

const hosts = [
  `postgresql://postgres.${ref}:${encodeURIComponent(password)}@aws-0-ap-southeast-1.pooler.supabase.com:6543/postgres`,
  `postgresql://postgres:${encodeURIComponent(password)}@db.${ref}.supabase.co:5432/postgres`,
];

let rows;
let lastErr;
for (const conn of hosts) {
  const client = new pg.Client({ connectionString: conn, ssl: { rejectUnauthorized: false } });
  try {
    await client.connect();
    const res = await client.query(
      `SELECT id::text, encrypted_password FROM auth.users WHERE encrypted_password IS NOT NULL`,
    );
    rows = res.rows;
    await client.end();
    break;
  } catch (e) {
    lastErr = e;
    try {
      await client.end();
    } catch {
      /* ignore */
    }
  }
}

if (!rows) {
  console.error("Could not connect to source DB:", lastErr?.message ?? lastErr);
  process.exit(1);
}

const lines = ["SET session_replication_role = replica;"];
for (const r of rows) {
  const hash = r.encrypted_password.replace(/'/g, "''");
  lines.push(
    `UPDATE auth.users SET encrypted_password = '${hash}' WHERE id = '${r.id}'::uuid;`,
  );
}
lines.push("SET session_replication_role = DEFAULT;");
const out = resolve(__dirname, "migration-export/auth-passwords.sql");
writeFileSync(out, lines.join("\n"));
console.log(`wrote ${out} (${rows.length} users with hashes)`);
