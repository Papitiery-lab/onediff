import { describe, expect, it } from "vitest";
import { FULL_MAGE } from "./mage";
import type { Item, ItemSet } from "./model";
import { distributePoints, scoreStats, solve, solveAll, survivability, type Objective } from "./solver";

const item = (i: number, k: Item["k"], l: number, f: [number, number, number][], s?: number): Item => ({ i, n: `i${i}`, e: `i${i}`, k, t: 1, l, ic: 0, f, ...(s ? { s } : {}) });
// effect ids: 12 = AP, 8 = MP, 9 = Vitality, 34 = % neutral resistance
const items: Item[] = [
  item(1, "amulet", 100, [[12, 1, 1]]),
  item(2, "amulet", 100, [[9, 500, 500]]),
  item(3, "hat", 100, [[8, 1, 1]]),
  item(4, "hat", 100, [[9, 300, 300]]),
  item(5, "belt", 100, [[12, 1, 1], [9, 100, 100]]),
  item(6, "ring", 100, [[9, 200, 200]]),
  item(7, "ring", 100, [[9, 150, 150]]),
  item(8, "ring", 100, [[8, 1, 1]]),
  item(9, "boots", 250, [[12, 5, 5]]),
];
const byId = new Map(items.map((i) => [i.i, i]));
const base = { level: 200, roll: "max" as const, scrolls: false, items, byId, setsById: new Map<number, ItemSet>(), banned: new Set<number>(), locked: {}, generations: 40, population: 60, seed: 7 };
const obj = (o: Partial<Objective> & { stat: string }): Objective => ({ mode: "atLeast", value: 0, weight: 1, strict: true, ...o });

describe("scoreStats", () => {
  it("is 0 when every goal is met and negative when one is missed", () => {
    expect(scoreStats({ ap: 9 }, [obj({ stat: "ap", value: 9 })])).toEqual({ score: 0, unmet: [] });
    const miss = scoreStats({ ap: 8 }, [obj({ stat: "ap", value: 9 })]);
    expect(miss.score).toBeLessThan(0);
    expect(miss.unmet).toEqual(["ap"]);
  });
  it("counts a percent resistance only up to the cap", () => {
    expect(scoreStats({ resFire: 80 }, [obj({ stat: "resFire", mode: "maximize", weight: 2 })]).score).toBe(100);
  });
  it("survivability grows with life and with resistances", () => {
    const a = survivability({ vit: 1000 });
    expect(survivability({ vit: 2000 })).toBeGreaterThan(a);
    expect(survivability({ vit: 1000, resFire: 30, resEarth: 30, resWater: 30, resAir: 30, resNeutral: 30 })).toBeGreaterThan(a);
  });
});

describe("solveAll", () => {
  it("reaches the stated goals and maximises the rest", () => {
    const res = solveAll({ ...base, objectives: [obj({ stat: "ap", value: 9 }), obj({ stat: "vit", mode: "maximize", weight: 1, strict: false })] });
    const best = res[0];
    // 7 AP base: needs +2 AP, from the amulet and the belt (the boots are too high a level).
    expect(best.unmet).toEqual([]);
    expect(best.stats.ap).toBeGreaterThanOrEqual(9);
    expect(best.slots.boots).toBeUndefined();
    expect(res.length).toBeGreaterThan(1);
  });
  it("keeps locks and respects bans", () => {
    const res = solveAll({ ...base, locked: { hat: 4 }, banned: new Set([2]), objectives: [obj({ stat: "vit", mode: "maximize", weight: 1, strict: false })] });
    for (const b of res) {
      expect(b.slots.hat).toBe(4);
      expect(Object.values(b.slots)).not.toContain(2);
    }
  });
  it("never puts the same item twice", () => {
    const res = solveAll({ ...base, objectives: [obj({ stat: "vit", mode: "maximize", weight: 1, strict: false })] });
    for (const b of res) {
      const ids = Object.values(b.slots);
      expect(new Set(ids).size).toBe(ids.length);
    }
  });
  it("is the same for the same seed", () => {
    const o = [obj({ stat: "mp", value: 4 }), obj({ stat: "vit", mode: "maximize", weight: 1, strict: false })];
    expect(solveAll({ ...base, objectives: o })).toEqual(solveAll({ ...base, objectives: o }));
  });
});

describe("pet and mount", () => {
  it("never wears a pet and a mount together", () => {
    const pm = [...items, item(20, "pet", 50, [[9, 400, 400]]), item(21, "mount", 50, [[9, 450, 450]])];
    const res = solveAll({ ...base, items: pm, byId: new Map(pm.map((i) => [i.i, i])), objectives: [obj({ stat: "vit", mode: "maximize", strict: false })] });
    expect(res.length).toBeGreaterThan(0);
    for (const r of res) expect(r.slots.pet != null && r.slots.mount != null).toBe(false);
  });
});

describe("equip conditions", () => {
  it("never wears an item whose condition the build fails", () => {
    // a hat that needs fewer than 12 AP: the build below reaches 12 AP, so it is refused
    const cond = [...items, { ...item(30, "hat", 50, [[9, 5000, 5000]]), q: [12, "<", 12] as [number, "<", number] }, item(31, "belt", 50, [[12, 5, 5]])];
    const res = solveAll({ ...base, items: cond, byId: new Map(cond.map((i) => [i.i, i])), objectives: [obj({ stat: "ap", value: 12 }), obj({ stat: "vit", mode: "maximize", strict: false })] });
    expect(res.length).toBeGreaterThan(0);
    for (const r of res) if (r.stats.ap >= 12) expect(Object.values(r.slots)).not.toContain(30);
  });
});

describe("equip conditions on sets and characteristics", () => {
  const vit = [obj({ stat: "vit", mode: "maximize", strict: false })];
  const run = (list: Item[], sets: ItemSet[] = []) => solveAll({ ...base, items: list, byId: new Map(list.map((i) => [i.i, i])), setsById: new Map(sets.map((s) => [s.i, s])), objectives: vit });
  it("never wears a one-bonus trophy with two set bonuses", () => {
    const q: Item["q"] = [72, "<", 2];
    const list = [item(1, "hat", 1, [[9, 10, 10]], 5), item(2, "cloak", 1, [[9, 10, 10]], 5), item(3, "belt", 1, [[9, 10, 10]], 6), item(4, "boots", 1, [[9, 10, 10]], 6), { ...item(5, "trophy", 1, [[9, 90, 90]]), q }];
    const set = (i: number): ItemSet => ({ i, n: "", e: "", l: 1, b: { "2": [[9, 100, 100]] } });
    const res = run(list, [set(5), set(6)]);
    // Both sets are worth more than the trophy with one of them: 240 against 230.
    expect(res[0].stats.vit).toBe(240);
    for (const r of res) expect(r.blocked).toEqual([]);
  });
  it("finds the gear that lets a weapon be worn", () => {
    const list = [{ ...item(1, "weapon", 1, [[9, 900, 900]]), q: [45, ">", 299] as Item["q"] }, item(2, "hat", 1, [[45, 300, 300]]), item(3, "hat", 1, [[9, 100, 100]])];
    const res = run(list);
    expect(res[0].slots).toMatchObject({ weapon: 1, hat: 2 });
    expect(res[0].blocked).toEqual([]);
  });
});

describe("game caps", () => {
  it("never reports more than 12 AP", () => {
    const r = solveAll({ ...base, objectives: [obj({ stat: "ap", mode: "maximize", strict: false })] });
    for (const b of r) expect(b.stats.ap).toBeLessThanOrEqual(12);
  });
});

describe("fast scoring", () => {
  it("ranks builds with the same totals as the sheet", () => {
    const objectives = [obj({ stat: "ap", value: 9 }), obj({ stat: "surv", mode: "maximize", strict: false }), obj({ stat: "agi", mode: "maximize", weight: 2, strict: false })];
    const it = solve({ ...base, mage: FULL_MAGE, objectives });
    let best = -Infinity;
    let r = it.next();
    for (; !r.done; r = it.next()) best = Math.max(best, r.value.best);
    expect(r.value[0].score).toBeCloseTo(best, 6);
  });
});

describe("distributePoints", () => {
  it("spends vitality first, then the element, within the capital", () => {
    const p = distributePoints(200, undefined, { element: "int", vit: 100 });
    expect(p.vit).toBe(100);
    // 995 points: 100 in Vitality, then 100 at 1, 100 at 2, 100 at 3 and 73 at 4 (the last 3 points buy nothing).
    expect(p.int).toBe(373);
    expect(p.str).toBe(0);
  });
});
