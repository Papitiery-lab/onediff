import { after } from "next/server";
import { getDb } from "@/core/db";
import { getForeverItem, getRetailItemLite, readItemMeta } from "@/games/wow/blizzard";
import type { ItemMeta } from "@/games/wow/forever-ah-model";

/** Items already read in this process (also the only store when there is no database). */
const MEM = new Map<number, ItemMeta>();
const PENDING: number[] = [];
const QUEUED = new Set<number>();
let WORKER = false;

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
  let found: [number, ItemMeta][] = [];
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
    // Kept every ~240 items, so a restart in the middle loses little.
    if (found.length >= 240) {
      await save(found);
      found = [];
    }
  }
  await save(found);
}

/**
 * The class / subclass / slot of every item asked for. Known ones come from the database at once; the missing ones, most wanted
 * first (`ids` is in that order), are read from Blizzard in the background after the page is sent (the page never waits for them,
 * unless `waitMs` says so). `coverage` is the share of the items known by the end.
 */
export async function getItemMetas(region: string, ids: number[], waitMs = 0): Promise<{ metas: Map<number, ItemMeta>; coverage: number }> {
  await load(ids);
  const missing = ids.filter((i) => !MEM.has(i));
  if (missing.length > 0) {
    if (waitMs > 0) await fill(region, missing, waitMs);
    // One background worker for the whole site: it takes the ids asked for, most wanted first, and stops when none is left.
    for (const i of ids)
      if (!MEM.has(i) && !QUEUED.has(i)) {
        QUEUED.add(i);
        PENDING.push(i);
      }
    if (!WORKER && PENDING.length > 0) {
      WORKER = true;
      after(async () => {
        try {
          while (PENDING.length > 0) {
            const batch = PENDING.splice(0, 240);
            for (const i of batch) QUEUED.delete(i);
            await fill(region, batch, 5 * 60_000);
          }
        } finally {
          WORKER = false;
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

export type ItemLabel = { name: string; quality: string; icon: string | null };
const LABELS = new Map<string, ItemLabel>();

/**
 * Name, quality and icon of the items on screen. Known ones come from memory or the database in one query; the few missing ones are
 * read from Blizzard (a first visit only) and stored after the page is sent, so no later visit reads Blizzard for them.
 */
export async function getItemLabels(region: string, ids: number[], lang: "fr" | "en"): Promise<Map<number, ItemLabel>> {
  const loc = lang === "en" ? "en_GB" : "fr_FR";
  const out = new Map<number, ItemLabel>();
  let todo = ids.filter((i) => {
    const m = LABELS.get(`${lang}/${i}`);
    if (m) out.set(i, m);
    return !m;
  });
  if (todo.length > 0) {
    const db = await getDb().catch(() => null);
    if (db) {
      try {
        const rows = await db.query<{ id: number; name: string; quality: string; icon: string | null }>(`SELECT id, name, quality, icon FROM wow_item_label WHERE lang = $1 AND id = ANY($2::int[])`, [lang, todo]);
        for (const r of rows) {
          const l = { name: r.name, quality: r.quality, icon: r.icon };
          LABELS.set(`${lang}/${r.id}`, l);
          out.set(r.id, l);
        }
        todo = todo.filter((i) => !out.has(i));
      } catch (e) {
        console.error(e);
      }
    }
  }
  if (todo.length > 0) {
    const read = await Promise.all(todo.map(async (id) => ((await getForeverItem(id, loc, region)) ?? (await getRetailItemLite(id, loc, region)))));
    const fresh: [number, ItemLabel][] = [];
    todo.forEach((id, k) => {
      const r = read[k];
      if (r?.name) {
        const l = { name: r.name, quality: r.quality, icon: r.icon };
        LABELS.set(`${lang}/${id}`, l);
        out.set(id, l);
        fresh.push([id, l]);
      }
    });
    if (fresh.length > 0)
      after(async () => {
        const db = await getDb().catch(() => null);
        if (!db) return;
        try {
          await db.query(`INSERT INTO wow_item_label (id, lang, name, quality, icon) SELECT * FROM unnest($1::int[], $2::text[], $3::text[], $4::text[], $5::text[]) ON CONFLICT (id, lang) DO NOTHING`, [
            fresh.map((f) => f[0]),
            fresh.map(() => lang),
            fresh.map((f) => f[1].name),
            fresh.map((f) => f[1].quality),
            fresh.map((f) => f[1].icon),
          ]);
        } catch (e) {
          console.error(e);
        }
      });
  }
  return out;
}
