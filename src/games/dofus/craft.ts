import { SLOT_IDS, type Build } from "./model";

/** What the workshop knows of a build: how many of each resource the player owns, and the items they already have. Kept inside the build, so it follows the player's account. */
export type Craft = { have?: Record<string, number>; done?: number[]; /** Also craft the ingredients that have a recipe of their own. */ split?: boolean };

/** Ingredient: [name fr, name en, icon, level, type]. */
export type Thing = [string, string, number, number, number];
export type Recipes = {
  jobs: Record<string, [string, string]>;
  types: Record<string, [string, string]>;
  things: Record<string, Thing>;
  /** Item -> [job, ingredient, quantity, ingredient, quantity...]. */
  recipes: Record<string, number[]>;
};

export type Need = { id: number; need: number; have: number; /** Crafted here from other lines of the list. */ made: boolean };
export type Work = { items: { id: number; n: number; job: number | null; done: boolean }[]; needs: Need[]; ready: number };

/** More than any recipe of the game asks for, and short to type. */
export const MAX_HAVE = 99_999;

export function ingredientsOf(r: Recipes, id: number): [id: number, n: number][] {
  const row = r.recipes[id];
  if (!row) return [];
  return Array.from({ length: (row.length - 1) / 2 }, (_, k) => [row[1 + 2 * k], row[2 + 2 * k]]);
}

/** Everything a build asks for, each resource counted once for the whole build. An ingredient already owned is not broken down. */
export function workOf(build: Pick<Build, "slots" | "craft">, r: Recipes): Work {
  const { have = {}, done = [], split = false } = build.craft ?? {};
  const worn = new Map<number, number>();
  for (const s of SLOT_IDS) {
    const id = build.slots[s];
    if (id) worn.set(id, (worn.get(id) ?? 0) + 1);
  }
  const items = [...worn].map(([id, n]) => ({ id, n, job: r.recipes[id]?.[0] ?? null, done: done.includes(id) }));

  const total = new Map<number, number>();
  const add = (id: number, times: number) => {
    for (const [x, n] of ingredientsOf(r, id)) total.set(x, (total.get(x) ?? 0) + n * times);
  };
  for (const it of items) if (!it.done) add(it.id, it.n);
  const owned = (id: number) => have[id] ?? 0;
  const made = new Set<number>();
  if (split) {
    // An ingredient is broken down only once every line that asks for it has been: its total is then final.
    const seen = new Set<number>();
    const order: number[] = [];
    const visit = (id: number) => {
      if (seen.has(id)) return;
      seen.add(id);
      for (const [x] of ingredientsOf(r, id)) visit(x);
      order.push(id);
    };
    for (const id of [...total.keys()]) visit(id);
    for (const id of order.reverse()) {
      const missing = (total.get(id) ?? 0) - owned(id);
      if (!r.recipes[id] || !total.has(id)) continue;
      made.add(id);
      if (missing > 0) add(id, missing);
    }
  }
  const needs = [...total].map(([id, need]) => ({ id, need, have: owned(id), made: made.has(id) }));
  return { items, needs, ready: needs.filter((x) => x.have >= x.need).length };
}

/** The workshop after a change of quantity; zero is not kept. */
export function withHave(c: Craft | undefined, id: number, n: number): Craft {
  const have = { ...c?.have };
  const v = Number.isFinite(n) ? Math.min(MAX_HAVE, Math.max(0, Math.floor(n))) : 0;
  if (v) have[id] = v;
  else delete have[id];
  return { ...c, have };
}

export function withDone(c: Craft | undefined, id: number): Craft {
  const done = c?.done ?? [];
  return { ...c, done: done.includes(id) ? done.filter((x) => x !== id) : [...done, id] };
}

/** What is still missing, one line per resource, to paste anywhere. */
export const missingText = (needs: Need[], name: (id: number) => string) =>
  needs.filter((x) => x.have < x.need).map((x) => `${x.need - x.have} x ${name(x.id)}`).join("\n");
