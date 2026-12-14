/**
 * Split import.sql into statement-safe batches for Supabase MCP execute_sql.
 */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const sql = readFileSync(resolve(__dirname, "migration-export/import.sql"), "utf8");

const statements = sql
  .split(/;\s*\n/)
  .map((s) => s.trim())
  .filter(Boolean)
  .map((s) => (s.endsWith(";") ? s : `${s};`));

const outDir = resolve(__dirname, "migration-export/batches");
mkdirSync(outDir, { recursive: true });

const maxChars = 12000;
let batch = [];
let batchLen = 0;
let batchNo = 0;

function flush(isLast) {
  if (!batch.length) return;
  batchNo += 1;
  const body = [
    "SET session_replication_role = replica;",
    ...batch,
    ...(isLast ? ["SET session_replication_role = DEFAULT;"] : []),
  ].join("\n");
  writeFileSync(
    resolve(outDir, `batch-${String(batchNo).padStart(3, "0")}.sql`),
    body,
  );
  batch = [];
  batchLen = 0;
}

for (let i = 0; i < statements.length; i++) {
  const stmt = statements[i];
  if (batchLen + stmt.length + 1 > maxChars && batch.length) flush(false);
  batch.push(stmt);
  batchLen += stmt.length + 1;
}
flush(true);
console.log(`statements=${statements.length} batches=${batchNo}`);
