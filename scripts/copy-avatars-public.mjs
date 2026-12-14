/**
 * Copy avatar objects from legacy public URLs into destination storage.
 * Requires SUPABASE_SERVICE_ROLE_KEY (destination) in .env.local.
 */
import { createClient } from "@supabase/supabase-js";
import { existsSync, readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, "..");
const LEGACY = "https://bskdwmqkxaparczucwrr.supabase.co";
const DEST = "https://rlklejrzxzskcvoqqola.supabase.co";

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

const destKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const destUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? DEST;

if (!destKey) {
  console.error("Set SUPABASE_SERVICE_ROLE_KEY in .env.local to upload avatars.");
  process.exit(1);
}

const dest = createClient(destUrl, destKey, {
  auth: { persistSession: false },
});

const data = JSON.parse(
  readFileSync(resolve(__dirname, "migration-export/data.json"), "utf8"),
);

const paths = new Set();
for (const row of data.tables.profiles ?? []) {
  const url = row.avatar_url;
  if (!url || typeof url !== "string") continue;
  const marker = "/storage/v1/object/public/avatars/";
  const idx = url.indexOf(marker);
  if (idx === -1) continue;
  paths.add(url.slice(idx + marker.length));
}

async function main() {
  console.log(`unique avatar paths: ${paths.size}`);
  for (const objectPath of paths) {
    const legacyUrl = `${LEGACY}/storage/v1/object/public/avatars/${objectPath}`;
    const res = await fetch(legacyUrl);
    if (!res.ok) {
      console.warn(`skip ${objectPath}: download ${res.status}`);
      continue;
    }
    const buf = Buffer.from(await res.arrayBuffer());
    const contentType = res.headers.get("content-type") ?? "image/webp";
    const { error } = await dest.storage
      .from("avatars")
      .upload(objectPath, buf, { upsert: true, contentType });
    if (error) console.warn(`upload ${objectPath}:`, error.message);
    else console.log(`copied ${objectPath}`);
  }
  console.log("done");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
