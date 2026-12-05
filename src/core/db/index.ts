import { neon } from "@neondatabase/serverless";
import { SCHEMA } from "./schema";

/** Smallest interface both Neon (production) and PGlite (tests) fit. */
export type Db = { query<T = Record<string, unknown>>(text: string, params?: unknown[]): Promise<T[]> };

let cached: { db: Db; ready: Promise<void> } | null | undefined;

/** Runs the schema once per process: every statement is idempotent (IF NOT EXISTS). */
export async function migrate(db: Db): Promise<void> {
  for (const statement of SCHEMA) await db.query(statement);
}

/** The database, or null when DATABASE_URL is not set (the site then keeps accounts in a cookie). */
export async function getDb(): Promise<Db | null> {
  if (cached === undefined) {
    const url = process.env.DATABASE_URL;
    if (!url) cached = null;
    else {
      const sql = neon(url);
      const db: Db = { query: async (text, params) => (await sql.query(text, params ?? [])) as never };
      const ready = migrate(db);
      // A failed migration (network blip) must not poison the process: retry on the next call.
      ready.catch(() => {
        cached = undefined;
      });
      cached = { db, ready };
    }
  }
  if (!cached) return null;
  await cached.ready;
  return cached.db;
}

export const hasDatabase = () => Boolean(process.env.DATABASE_URL);
