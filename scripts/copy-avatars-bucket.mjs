/**
 * Copy all objects from legacy avatars bucket to destination.
 * Requires SUPABASE_SOURCE_* and dest URL + SUPABASE_SERVICE_ROLE_KEY in .env.local.
 */
import { createClient } from "@supabase/supabase-js";
import { existsSync, readFileSync } from "node:fs";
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

const sourceUrl = process.env.SUPABASE_SOURCE_URL;
const sourceKey = process.env.SUPABASE_SOURCE_SERVICE_ROLE_KEY;
const destUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const destKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!sourceUrl || !sourceKey || !destUrl || !destKey) {
  console.error(
    "Need SUPABASE_SOURCE_URL, SUPABASE_SOURCE_SERVICE_ROLE_KEY, NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY",
  );
  process.exit(1);
}

const source = createClient(sourceUrl, sourceKey, {
  auth: { persistSession: false },
});
const dest = createClient(destUrl, destKey, {
  auth: { persistSession: false },
});

const BUCKET = "avatars";

async function listAll(prefix = "") {
  const out = [];
  let offset = 0;
  const limit = 100;
  for (;;) {
    const { data, error } = await source.storage.from(BUCKET).list(prefix, {
      limit,
      offset,
      sortBy: { column: "name", order: "asc" },
    });
    if (error) throw error;
    if (!data?.length) break;
    for (const item of data) {
      const path = prefix ? `${prefix}/${item.name}` : item.name;
      if (item.id == null) {
        out.push(...(await listAll(path)));
      } else {
        out.push(path);
      }
    }
    if (data.length < limit) break;
    offset += limit;
  }
  return out;
}

async function main() {
  const { error: bucketErr } = await dest.storage.createBucket(BUCKET, {
    public: true,
  });
  if (bucketErr && !/already exists/i.test(bucketErr.message)) {
    console.warn("createBucket:", bucketErr.message);
  }

  const paths = await listAll();
  console.log(`objects to copy: ${paths.length}`);

  for (const objectPath of paths) {
    const { data: blob, error: dlErr } = await source.storage
      .from(BUCKET)
      .download(objectPath);
    if (dlErr) {
      console.warn(`skip download ${objectPath}:`, dlErr.message);
      continue;
    }
    const buf = Buffer.from(await blob.arrayBuffer());
    const { error: upErr } = await dest.storage
      .from(BUCKET)
      .upload(objectPath, buf, { upsert: true, contentType: blob.type || undefined });
    if (upErr) {
      console.warn(`skip upload ${objectPath}:`, upErr.message);
    } else {
      console.log(`copied ${objectPath}`);
    }
  }
  console.log("avatar copy done");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
