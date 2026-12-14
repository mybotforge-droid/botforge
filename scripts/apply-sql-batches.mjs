/**
 * Apply migration batches via direct Postgres (needs SUPABASE_DB_PASSWORD in .env.local).
 * Falls back to printing batch paths for MCP execute_sql.
 */
import pg from "pg";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");

function loadEnvLocal() {
  const p = path.join(root, ".env.local");
  if (!fs.existsSync(p)) return;
  for (const line of fs.readFileSync(p, "utf8").split(/\r?\n/)) {
    const t = line.trim();
    if (!t || t.startsWith("#")) continue;
    const i = t.indexOf("=");
    if (i <= 0) continue;
    const k = t.slice(0, i).trim();
    let v = t.slice(i + 1).trim();
    if (
      (v.startsWith('"') && v.endsWith('"')) ||
      (v.startsWith("'") && v.endsWith("'"))
    ) {
      v = v.slice(1, -1);
    }
    if (process.env[k] == null) process.env[k] = v;
  }
}

loadEnvLocal();

const batchesDir = path.join(__dirname, "migration-export/batches");
const files = fs
  .readdirSync(batchesDir)
  .filter((f) => f.endsWith(".sql"))
  .sort();

const password = process.env.SUPABASE_DB_PASSWORD;
const ref = "rlklejrzxzskcvoqqola";

if (!password) {
  console.error("Missing SUPABASE_DB_PASSWORD — set in .env.local or run batches via Supabase MCP execute_sql.");
  for (const f of files) console.log(path.join(batchesDir, f));
  process.exit(1);
}

const hosts = [
  `postgresql://postgres.${ref}:${encodeURIComponent(password)}@aws-0-ap-southeast-1.pooler.supabase.com:6543/postgres`,
  `postgresql://postgres:${encodeURIComponent(password)}@db.${ref}.supabase.co:5432/postgres`,
];

let lastErr;
for (const conn of hosts) {
  const client = new pg.Client({ connectionString: conn, ssl: { rejectUnauthorized: false } });
  try {
    await client.connect();
    for (const f of files) {
      const sql = fs.readFileSync(path.join(batchesDir, f), "utf8");
      console.log(`running ${f} (${sql.length} bytes)`);
      await client.query(sql);
    }
    await client.end();
    console.log("import complete");
    process.exit(0);
  } catch (e) {
    lastErr = e;
    try {
      await client.end();
    } catch {
      /* ignore */
    }
  }
}

console.error("All connection attempts failed:", lastErr?.message ?? lastErr);
process.exit(1);
