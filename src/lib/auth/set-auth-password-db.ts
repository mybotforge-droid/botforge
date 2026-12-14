import pg from "pg";

const DEST_REF = "rlklejrzxzskcvoqqola";

function destDbPassword(): string | null {
  const p = process.env.SUPABASE_DB_PASSWORD?.trim();
  return p || null;
}

function destConnectionStrings(password: string): string[] {
  return [
    `postgresql://postgres.${DEST_REF}:${encodeURIComponent(password)}@aws-0-ap-southeast-1.pooler.supabase.com:6543/postgres`,
    `postgresql://postgres:${encodeURIComponent(password)}@db.${DEST_REF}.supabase.co:5432/postgres`,
  ];
}

/** Set bcrypt hash via direct Postgres when Admin API key is unavailable. */
export async function setAuthPasswordViaDatabase(
  userId: string,
  plainPassword: string,
): Promise<boolean> {
  const password = destDbPassword();
  if (!password) return false;

  let lastErr: unknown;
  for (const conn of destConnectionStrings(password)) {
    const client = new pg.Client({
      connectionString: conn,
      ssl: { rejectUnauthorized: false },
    });
    try {
      await client.connect();
      await client.query("SET session_replication_role = replica;");
      await client.query(
        `UPDATE auth.users
         SET encrypted_password = extensions.crypt($1, extensions.gen_salt('bf'))
         WHERE id = $2::uuid AND encrypted_password IS NULL`,
        [plainPassword, userId],
      );
      await client.query("SET session_replication_role = DEFAULT;");
      await client.end();
      return true;
    } catch (e) {
      lastErr = e;
      try {
        await client.end();
      } catch {
        /* ignore */
      }
    }
  }
  console.error("[auth] setAuthPasswordViaDatabase failed:", lastErr);
  return false;
}