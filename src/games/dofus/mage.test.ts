import { describe, expect, it } from "vitest";
import itemsJson from "./data/items.json";
import setsJson from "./data/sets.json";
import { applyDraco, applyRune, canDraco, canRune, isDraco, isHand, handRange, isRune, NO_MAGE, variants, worked, type MageOptions } from "./mage";
import { computeBuild, decodeBuild, encodeBuild, newBuild, type Build, type Effect, type Item, type ItemSet } from "./model";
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

describe("lines typed by the player", () => {
  const belt = { ...hat([[9, 151, 200], [45, 41, 60], [29, -5, -3]]), k: "belt" } as Item;
  it("replaces a line, adds one, and leaves the rest as it was", () => {
    expect(worked(belt, undefined, undefined, false, [[9, 187], [62, 10]])).toEqual([[9, 187, 187], [45, 41, 60], [29, -5, -3], [62, 10, 10]]);
  });
  it("comes last, over the rune and the dracorune", () => {
    expect(worked(belt, "t9", "str>agi", false, [[36, 55]])).toEqual([[9, 251, 300], [36, 55, 55], [29, -5, -3]]);
  });
  it("stops at what magecraft can reach, and never adds AP", () => {
    expect(handRange(belt, belt.f, 9)).toEqual([0, 605]);
    expect(handRange(belt, belt.f, 29)).toEqual([-5, 12]);
    expect(handRange(belt, belt.f, 12)).toBeNull();
    expect(worked(belt, undefined, undefined, false, [[45, 900], [12, 1]])[1]).toEqual([45, 121, 121]);
  });
  it("a Dofus only has its own lines, within its own roll", () => {
    const d = { ...hat([[29, 11, 20]]), k: "dofus" } as Item;
    expect([handRange(d, d.f, 29), handRange(d, d.f, 9)]).toEqual([[11, 20], null]);
  });
  it("travels in the share link, and nothing strange comes back", () => {
    const b = { ...newBuild("a"), slots: { belt: 5 }, hand: { belt: [[9, 187]] as [number, number][] } };
    expect(decodeBuild(encodeBuild(b), "b")?.hand).toEqual(b.hand);
    expect([isHand([[9, 1], [9, 2]]), isHand([[9999, 1]]), isHand([[9, 1.5]]), isHand([]), isHand("x")]).toEqual([false, false, false, false, false]);
  });
  it("counts in the build, and the search leaves the piece alone", () => {
    const it = items.find((i) => i.k === "belt" && i.l <= 200 && i.f.some((e) => e[0] === 9 && e[2] > 100) && !i.q)!;
    const b = { ...newBuild("a"), slots: { belt: it.i } };
    const vit = (x: Build) => computeBuild(x, byId, setsById).stats.vit;
    const top = it.f.find((e) => e[0] === 9)![2];
    expect(vit({ ...b, hand: { belt: [[9, 7]] } })).toBe(vit(b) - top + 7);
    const objectives: Objective[] = [{ stat: "vit", mode: "maximize", value: 0, weight: 1, strict: false }];
    const [r] = solveAll({ level: 200, roll: "max", scrolls: true, locked: { belt: it.i }, hand: { belt: [[9, 7]] }, mage: ALL, banned: new Set(), objectives, items, byId, setsById, population: 20, generations: 10 });
    expect([r.hand, r.rune?.belt, r.draco?.belt, r.exo?.belt]).toEqual([{ belt: [[9, 7]] }, undefined, undefined, undefined]);
    expect(r.stats).toEqual(computeBuild({ ...newBuild("z"), slots: r.slots, exo: r.exo, rune: r.rune, draco: r.draco, hand: r.hand }, byId, setsById).stats);
  });
  it("reaches a goal of dodge with wisdom, and counts it like the build", () => {
    const base = { level: 200, roll: "max" as const, scrolls: true, locked: {}, mage: ALL, banned: new Set<number>(), items, byId, setsById, population: 30, generations: 20 };
    const objectives: Objective[] = [{ stat: "mpDodge", mode: "atLeast", value: 90, weight: 1, strict: true }, { stat: "pushRes", mode: "atLeast", value: 60, weight: 1, strict: true }, { stat: "vit", mode: "maximize", value: 0, weight: 1, strict: false }];
    const [r] = solveAll({ ...base, objectives });
    expect(r.unmet).toEqual([]);
    expect(r.stats.mpDodge).toBeGreaterThanOrEqual(90);
    expect(r.stats.pushRes).toBeGreaterThanOrEqual(60);
  });
  it("with every place kept, only the magecraft is searched", () => {
    const it = items.find((i) => i.k === "belt" && i.l <= 200 && !i.q)!;
    const objectives: Objective[] = [{ stat: "vit", mode: "maximize", value: 0, weight: 1, strict: false }];
    const all = Object.fromEntries((["amulet", "ring1", "boots", "hat", "cloak", "shield"] as const).map((s) => [s, items.find((i) => i.k === s.replace("1", "") && i.l <= 200 && !i.q)!.i]));
    const r = solveAll({ level: 200, roll: "max", scrolls: true, locked: { ...all, belt: it.i }, mage: ALL, banned: new Set(items.map((x) => x.i)), objectives, items, byId, setsById, population: 20, generations: 10 });
    expect(Object.values(r[0].rune ?? {}).every((x) => x === "t9")).toBe(true);
    expect(Object.keys(r[0].rune ?? {})).toHaveLength(7);
  });
});
