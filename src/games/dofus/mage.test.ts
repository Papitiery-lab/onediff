import { describe, expect, it } from "vitest";
import itemsJson from "./data/items.json";
import setsJson from "./data/sets.json";
import { applyDraco, applyRune, canDraco, canRune, isDraco, isRune, NO_MAGE, variants, worked, type MageOptions } from "./mage";
import { computeBuild, decodeBuild, encodeBuild, newBuild, type Effect, type Item, type ItemSet } from "./model";
import { solveAll, type Objective } from "./solver";

const items = itemsJson as unknown as Item[];
const byId = new Map(items.map((i) => [i.i, i]));
const setsById = new Map((setsJson as unknown as ItemSet[]).map((s) => [s.i, s]));
const ALL: MageOptions = { transcend: true, over: false, percent: false, exo: { ap: true, mp: true, range: true, ring: true, max: 3 }, dracoAttack: true, dracoIvory: true, dracoMax: 9 };
const hat = (f: Effect[], s?: number) => ({ i: 1, n: "", e: "", k: "hat", t: 1, l: 200, ic: 0, f, ...(s ? { s } : {}) }) as Item;

describe("dracorunes", () => {
  it("moves the characteristic and the damage of one element together", () => {
    expect(applyDraco([[45, 71, 100], [48, 14, 18], [49, 14, 18], [9, 1, 2]], "str>agi")).toEqual([[36, 71, 100], [47, 14, 18], [49, 14, 18], [9, 1, 2]]);
  });
  it("never creates an element the item already has", () => {
    expect(canDraco(hat([]), [[45, 1, 60], [36, 1, 60]], "str>agi")).toBe(false);
    expect(canDraco(hat([]), [[45, 1, 60], [47, 1, 5]], "str>agi")).toBe(false);
    expect(canDraco(hat([]), [[45, 1, 60]], "str>agi")).toBe(true);
    expect(canDraco(hat([]), [[45, 1, 60]], "int>agi")).toBe(false);
  });
  it("ebony keeps 70% of the highest line, not of the sum", () => {
    expect(applyDraco([[45, 100, 100], [13, 90, 90], [48, 20, 20], [61, 18, 18], [22, -10, -5]], "ebony")).toEqual([[22, -10, -5], [32, 70, 70], [30, 14, 14]]);
  });
  it("ivory moves a resistance, percent and flat, and leaves the others", () => {
    expect(applyDraco([[37, 5, 7], [14, 10, 15], [46, 1, 2]], "ivory:fire>water")).toEqual([[17, 5, 7], [82, 10, 15], [46, 1, 2]]);
  });
  it("is refused on the sets the game excludes and on what no mage works on", () => {
    expect(canDraco(hat([], 460), [[45, 1, 60]], "str>agi")).toBe(false);
    expect(canDraco({ k: "trophy" }, [[45, 1, 60]], "str>agi")).toBe(false);
  });
});

describe("runes", () => {
  it("adds a transcendence rune to a line or as a new one", () => {
    expect(applyRune([[36, 50, 60]], "t36")).toEqual([[36, 70, 80]]);
    expect(applyRune([], "t9")).toEqual([[9, 100, 100]]);
  });
  it("pushes a line over only when its limit is higher", () => {
    expect(canRune(hat([]), [[9, 300, 400]], "o9")).toBe(true);
    expect(applyRune([[9, 300, 400]], "o9")).toEqual([[9, 505, 505]]);
    expect(canRune(hat([]), [[48, 20, 25]], "o48")).toBe(false);
    expect(canRune(hat([]), [], "o9")).toBe(false);
  });
  it("counts no rune on an item that carries an exo, and the dracorune last", () => {
    const it1 = hat([[45, 80, 80]]);
    expect(worked(it1, "t45", "str>agi")).toEqual([[36, 100, 100]]);
    expect(worked(it1, "t45", "str>agi", true)).toEqual([[36, 80, 80]]);
  });
  it("offers percent runes only when asked", () => {
    const wanted = new Set([37]);
    expect(variants(hat([]), { ...NO_MAGE, transcend: true }, wanted)).toHaveLength(1);
    expect(variants(hat([]), { ...NO_MAGE, transcend: true, percent: true }, wanted)).toHaveLength(2);
  });
});

describe("share link", () => {
  it("carries runes and dracorunes, and drops what it does not know", () => {
    const b = { ...newBuild("a"), slots: { hat: 1 }, rune: { hat: "t36" as const }, draco: { hat: "str>agi" as const } };
    expect(decodeBuild(encodeBuild(b), "b")).toMatchObject({ rune: b.rune, draco: b.draco });
    expect(decodeBuild(encodeBuild({ ...b, rune: { hat: "t99999" } as never, draco: { hat: "str>moon" } as never }), "b")).not.toHaveProperty("rune");
    expect([isDraco("str>str"), isDraco("ivory:fire>air"), isRune("t12"), isRune("o9")]).toEqual([false, true, false, true]);
  });
});

describe("La Forge with magecraft", () => {
  const goal = (stat: string, value: number): Objective => ({ stat, mode: "atLeast", value, weight: 1, strict: true });
  const max = (stat: string, weight: number): Objective => ({ stat, mode: "maximize", value: 0, weight, strict: false });
  const objectives = [goal("ap", 11), goal("mp", 5), goal("range", 3), goal("vit", 4000), max("agi", 2), max("dmgAir", 6)];
  const base = { level: 200, roll: "max" as const, scrolls: true, plan: { element: "agi" as const, vit: 200 }, locked: { cloak: 20361, d1: 694 }, banned: new Set<number>(), objectives, items, byId, setsById, population: 60, generations: 40, seed: 7 };
  const totals = (b: ReturnType<typeof solveAll>[number]) => computeBuild({ ...newBuild("x"), slots: b.slots, exo: b.exo, rune: b.rune, draco: b.draco, points: { vit: 200, wis: 0, str: 0, int: 0, cha: 0, agi: 0 } }, byId, setsById).stats;
  const plain = solveAll(base)[0];
  const full = solveAll({ ...base, mage: ALL });

  it("does better than without, and keeps the imposed items", () => {
    expect(full[0].unmet).toEqual([]);
    expect(full[0].score).toBeGreaterThan(plain.score);
    for (const b of full) expect([b.slots.cloak, b.slots.d1]).toEqual([20361, 694]);
  });
  it("announces the totals the character sheet will show", () => {
    for (const b of full) for (const k of ["ap", "mp", "range", "vit", "dmgAir", "resFire", "power"]) expect(b.stats[k], k).toBe(totals(b)[k]);
  });
  it("respects the limits asked for", () => {
    for (const b of solveAll({ ...base, mage: { ...ALL, dracoMax: 2, exo: { ...ALL.exo, mp: false, ring: false, max: 1 } } })) {
      expect(Object.keys(b.draco ?? {}).length).toBeLessThanOrEqual(2);
      expect(Object.keys(b.exo ?? {}).length).toBeLessThanOrEqual(1);
      expect(Object.values(b.exo ?? {})).not.toContain("mp");
      expect(b.exo?.ring1 ?? b.exo?.ring2).toBeUndefined();
      for (const s of Object.keys(b.exo ?? {})) expect(b.rune).not.toHaveProperty(s);
    }
  });
});
