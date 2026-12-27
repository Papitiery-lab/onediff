import { describe, expect, it } from "vitest";
import classes from "./data/classes.json";
import data from "./data/items.json";
import sets from "./data/sets.json";
import { noFilters, searchItems } from "./item-search";
import { addLock, conditionText, fromBuild, lockIssues } from "./locks";
import { newBuild, type ClassInfo, type Item, type ItemSet } from "./model";
import { solveAll, type Objective } from "./solver";

const ITEMS = data as unknown as Item[];
const byId = new Map(ITEMS.map((i) => [i.i, i]));
const setsById = new Map((sets as unknown as ItemSet[]).map((s) => [s.i, s]));
const cls = (classes as unknown as ClassInfo[]).find((c) => c.s === "sacrieur");
const named = (n: string) => ITEMS.find((i) => i.n === n)!;
const RYKKE = named("Bravoure de Rykke Errel");
const POURPRE = named("Dofus Pourpre");
const goal = (stat: string, value: number): Objective => ({ stat, mode: "atLeast", value, weight: 1, strict: true });
const best = (stat: string, weight: number): Objective => ({ stat, mode: "maximize", value: 0, weight, strict: false });
const base = { level: 200, cls, plan: { element: "agi" as const, vit: 100 }, scrolls: true, objectives: [goal("ap", 11), goal("mp", 5), best("surv", 1)] };

describe("imposed items", () => {
  it("finds an item from the words a player types, type included", () => {
    const type = (t: number) => (t === RYKKE.t ? "Cape Cloak" : "");
    expect(searchItems(ITEMS, null, { ...noFilters(), q: "cape rykke errel" }, type).map((i) => i.i)).toEqual([RYKKE.i]);
  });
  it("puts each item on its place, and says when there is none left", () => {
    const rings = ITEMS.filter((i) => i.k === "ring").slice(0, 3);
    let l = addLock({}, RYKKE)!.locked;
    l = addLock(l, POURPRE)!.locked;
    expect(l).toEqual({ cloak: RYKKE.i, d1: POURPRE.i });
    l = addLock(addLock(l, rings[0])!.locked, rings[1])!.locked;
    expect(addLock(l, rings[2])).toBeNull();
    expect(addLock(l, rings[2], "ring2")!.locked.ring2).toBe(rings[2].i);
    expect(addLock(l, POURPRE)).toEqual({ locked: l, slot: "d1" });
  });
  it("builds around a Rykke Errel cloak and a Crimson Dofus, and reaches the goals", () => {
    const locked = { cloak: RYKKE.i, d1: POURPRE.i };
    expect(lockIssues({ ...base, locked }, byId)).toEqual([]);
    const res = solveAll({ ...base, roll: "max", locked, banned: new Set(), items: ITEMS, byId, setsById, generations: 80, population: 60, seed: 7 });
    expect(res.length).toBe(10);
    for (const b of res) expect([b.slots.cloak, b.slots.d1, b.blocked]).toEqual([RYKKE.i, POURPRE.i, []]);
    expect(res[0].unmet).toEqual([]);
  }, 30000);
  it("counts the exo of an imposed item", () => {
    const run = (exo?: { cloak: "ap" }) => solveAll({ ...base, objectives: [best("vit", 1)], roll: "max", locked: { cloak: RYKKE.i }, exo, banned: new Set(), items: [RYKKE], byId, setsById, generations: 2, population: 4, seed: 7 })[0].stats.ap;
    expect(run({ cloak: "ap" })).toBe(run() + 1);
  });
  it("explains a choice that cannot be worn", () => {
    expect(lockIssues({ ...base, level: 199, locked: { cloak: RYKKE.i } }, byId)).toEqual([{ kind: "level", items: [RYKKE], level: 200 }]);
    const wulan = named("Arc de Wulan");
    expect(lockIssues({ ...base, locked: { weapon: wulan.i } }, byId).map((x) => x.kind)).toEqual(["points"]);
    const fewAp = ITEMS.find((i) => JSON.stringify(i.q) === '[12,"<",12]')!;
    expect(lockIssues({ ...base, objectives: [goal("ap", 12)], locked: { d1: fewAp.i } }, byId).map((x) => x.kind)).toEqual(["goals"]);
    expect(lockIssues({ ...base, locked: { d1: fewAp.i } }, byId)).toEqual([]);
    const [p, q] = ITEMS.filter((i) => i.k === "prysma" && i.l <= 200);
    expect(lockIssues({ ...base, locked: { d1: p.i, d2: q.i } }, byId).map((x) => x.kind)).toContain("prysma");
  });
  it("writes a condition in words", () => {
    const name = (k: string) => ({ ap: "PA", str: "Force", cha: "Chance" })[k] ?? k;
    expect(conditionText(["and", [45, ">", 299], ["or", [22, ">", 99], [12, "<", 12]]], name, "fr")).toBe("au moins 300 Force et (au moins 100 Chance ou moins de 12 PA)");
  });
  it("starts from a build with its items, exos and main element", () => {
    const b = { ...newBuild("x"), level: 199, slots: { cloak: RYKKE.i }, exo: { cloak: "ap" as const }, points: { vit: 50, wis: 0, str: 100, int: 0, cha: 0, agi: 300 } };
    expect(fromBuild(b)).toMatchObject({ level: 199, plan: { element: "agi", vit: 50 }, locked: { cloak: RYKKE.i }, exo: { cloak: "ap" } });
  });
});
