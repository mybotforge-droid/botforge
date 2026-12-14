/**
 * Regenerate src/lib/supabase/database.types.ts via Supabase MCP is manual;
 * this script normalizes generated output (semicolons) when pasted to
 * scripts/migration-export/database.types.generated.ts
 */
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const generated = resolve(__dirname, "migration-export/database.types.generated.ts");
const out = resolve(__dirname, "../src/lib/supabase/database.types.ts");

if (!existsSync(generated)) {
  console.error(`Missing ${generated} — paste MCP generate_typescript_types output there.`);
  process.exit(1);
}

let src = readFileSync(generated, "utf8").trim();
if (!src.endsWith("\n")) src += "\n";
writeFileSync(out, src);
console.log(`updated ${out}`);
