import { after } from "next/server";
import { getDb } from "@/core/db";
import { readItemMeta } from "@/games/wow/blizzard";
import type { ItemMeta } from "@/games/wow/forever-ah-model";

/** Items already read in this process (also the only store when there is no database). */
const MEM = new Map<number, ItemMeta>();
const FILLING = new Set<string>();

/** What the database already knows about these items, merged into memory. */
async function load(ids: number[]): Promise<void> {
  const todo = ids.filter((i) => !MEM.has(i));
  if (todo.length === 0) return;
  const db = await getDb().catch(() => null);
  if (!db) return;
  try {
    for (let i = 0; i < todo.length; i += 5000) {
      const rows = await db.query<{ id: number; cls: number; sub: number; inv: string }>(`SELECT id, cls, sub, inv FROM wow_item_meta WHERE id = ANY($1::int[])`, [todo.slice(i, i + 5000)]);
      for (const r of rows) MEM.set(r.id, { cls: r.cls, sub: r.sub, inv: r.inv });
    }
  } catch (e) {
    console.error(e);
  }
}

async function save(found: [number, ItemMeta][]): Promise<void> {
  if (found.length === 0) return;
  const db = await getDb().catch(() => null);
  if (!db) return;
  try {
    await db.query(`INSERT INTO wow_item_meta (id, cls, sub, inv) SELECT * FROM unnest($1::int[], $2::smallint[], $3::smallint[], $4::text[]) ON CONFLICT (id) DO NOTHING`, [
      found.map((f) => f[0]),
      found.map((f) => f[1].cls),
      found.map((f) => f[1].sub),
      found.map((f) => f[1].inv),
    ]);
  } catch (e) {
    console.error(e);
  }
}

/** Reads the missing items from Blizzard (24 at a time, the shared limit), for at most `budgetMs`, and stores them. */
async function fill(region: string, ids: number[], budgetMs: number): Promise<void> {
  const end = Date.now() + budgetMs;
  const found: [number, ItemMeta][] = [];
  for (let i = 0; i < ids.length && Date.now() < end; i += 24) {
    const chunk = ids.slice(i, i + 24);
    const metas = await Promise.all(chunk.map((id) => readItemMeta(id, region)));
    chunk.forEach((id, k) => {
      const m = metas[k];
      if (m) {
        MEM.set(id, m);
        found.push([id, m]);
      }
    });
  }
  await save(found);
}

/**
 * The class / subclass / slot of every item asked for. Known ones come from the database at once; the missing ones, most wanted
 * first (`ids` is in that order), are read from Blizzard for up to `waitMs` in this request and the rest in the background
 * after the page is sent. `coverage` is the share of the items known by the end.
 */
export async function getItemMetas(region: string, ids: number[], waitMs = 4000): Promise<{ metas: Map<number, ItemMeta>; coverage: number }> {
  await load(ids);
  const missing = ids.filter((i) => !MEM.has(i));
  if (missing.length > 0) {
    await fill(region, missing, waitMs);
    const rest = ids.filter((i) => !MEM.has(i));
    const key = `${region}/${rest.length}/${rest[0] ?? 0}`;
    if (rest.length > 0 && !FILLING.has(key)) {
      FILLING.add(key);
      after(async () => {
        try {
          await fill(region, rest, 5 * 60_000);
        } finally {
          FILLING.delete(key);
        }
      });
    }
  }
  const metas = new Map<number, ItemMeta>();
  for (const i of ids) {
    const m = MEM.get(i);
    if (m) metas.set(i, m);
  }
  return { metas, coverage: ids.length ? metas.size / ids.length : 1 };
}
