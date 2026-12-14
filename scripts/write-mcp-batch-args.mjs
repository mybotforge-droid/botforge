import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const batchesDir = path.join(__dirname, "migration-export/batches");
const outDir = path.join(__dirname, "migration-export/mcp-args");
fs.mkdirSync(outDir, { recursive: true });

const files = fs
  .readdirSync(batchesDir)
  .filter((f) => f.endsWith(".sql"))
  .sort();

for (const f of files) {
  const sql = fs.readFileSync(path.join(batchesDir, f), "utf8");
  const out = path.join(outDir, f.replace(".sql", ".json"));
  fs.writeFileSync(
    out,
    JSON.stringify({ project_id: "rlklejrzxzskcvoqqola", query: sql }),
  );
}
console.log(`wrote ${files.length} arg files`);
