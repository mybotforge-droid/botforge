/**
 * Copy auth.users.encrypted_password from legacy Postgres into destination.
 *
 * Requires in .env.local:
 *   SUPABASE_SOURCE_DB_PASSWORD — legacy project DB password
 *   SUPABASE_DB_PASSWORD — destination project DB password (same file)
 *
 * Or set only SOURCE password and pass SQL to Supabase MCP execute_sql.
 */
import pg from "pg";
import { existsSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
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

const SOURCE_REF = "bskdwmqkxaparczucwrr";
const DEST_REF = "rlklejrzxzskcvoqqola";

async function connect(ref, password) {
  const hosts = [
    `postgresql://postgres.${ref}:${encodeURIComponent(password)}@aws-0-ap-southeast-1.pooler.supabase.com:6543/postgres`,
    `postgresql://postgres:${encodeURIComponent(password)}@db.${ref}.supabase.co:5432/postgres`,
  ];
  let lastErr;
  for (const conn of hosts) {
    const client = new pg.Client({ connectionString: conn, ssl: { rejectUnauthorized: false } });
    try {
      await client.connect();
      return client;
    } catch (e) {
      lastErr = e;
      try {
        await client.end();
      } catch {
        /* ignore */
      }
    }
  }
  throw lastErr ?? new Error("connect failed");
}

async function main() {
  const sourcePassword = process.env.SUPABASE_SOURCE_DB_PASSWORD;
  const destPassword = process.env.SUPABASE_DB_PASSWORD;

  if (!sourcePassword) {
    console.error("Missing SUPABASE_SOURCE_DB_PASSWORD in .env.local");
    process.exit(1);
  }

  const source = await connect(SOURCE_REF, sourcePassword);
  const { rows } = await source.query(
    `SELECT id::text, encrypted_password FROM auth.users WHERE encrypted_password IS NOT NULL`,
  );
  await source.end();

  const lines = ["SET session_replication_role = replica;"];
  for (const r of rows) {
    const hash = r.encrypted_password.replace(/'/g, "''");
    lines.push(
      `UPDATE auth.users SET encrypted_password = '${hash}' WHERE id = '${r.id}'::uuid AND encrypted_password IS NULL;`,
    );
  }
  lines.push("SET session_replication_role = DEFAULT;");
  const sql = lines.join("\n");

  const outDir = resolve(__dirname, "migration-export");
  mkdirSync(outDir, { recursive: true });
  const sqlPath = resolve(outDir, "auth-passwords.sql");
  writeFileSync(sqlPath, sql);
  console.log(`Wrote ${sqlPath} (${rows.length} password hashes)`);

  if (!destPassword) {
    console.log(
      "Set SUPABASE_DB_PASSWORD to apply automatically, or run the SQL via Supabase MCP execute_sql.",
    );
    return;
  }

  const dest = await connect(DEST_REF, destPassword);
  await dest.query(sql);
  await dest.end();
  console.log("Applied password hashes on destination.");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});