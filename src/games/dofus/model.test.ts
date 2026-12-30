import { describe, expect, it } from "vitest";
import type { Catalog } from "./catalog-lite";
import { aidOf, sheetOf } from "./poutch/sheet";
import { capitalAt, capitalCost, costOf, pointsFor, computeBuild, decodeBuild, encodeBuild, newBuild, parseItemList, slotsFor, withExo, type Item, type ItemSet } from "./model";

const item = (i: number, n: string, k: Item["k"], f: Item["f"], extra: Partial<Item> = {}): Item => ({ i, n, e: n, k, t: 1, l: 200, ic: 1, f, ...extra });
const ITEMS = [
  item(1, "Anneau A", "ring", [[9, 100, 200], [12, 1, 1]], { s: 7 }),
  item(2, "Anneau B", "ring", [[9, 10, 20]], { s: 7 }),
  item(3, "Cape C", "cloak", [[34, 5, 10], [31, -2, -2]]),
  item(4, "Chapeau Du Roi", "hat", [[8, 1, 1]], { l: 250 }),
];
const byId = new Map(ITEMS.map((x) => [x.i, x]));
const SETS = new Map<number, ItemSet>([[7, { i: 7, n: "S", e: "S", l: 200, b: { "2": [[9, 50, 50], [8, 1, 1]] } }]]);

describe("computeBuild", () => {
  it("starts from the base values", () => {
    const c = computeBuild(newBuild("a"), byId, SETS);
    expect(c.stats.ap).toBe(7);
    expect(c.stats.mp).toBe(3);
    expect(c.stats.vit).toBe(100); // scrolls
  });
  it("adds what agility gives to lock and flee, and wisdom to dodge and removal", () => {
    const worn = item(50, "Cape", "cloak", [[26, 5, 5], [75, 30, 30], [70, 40, 40]]);
    const b = { ...newBuild("a"), scrolls: false, points: { vit: 0, wis: 109, str: 0, int: 0, cha: 0, agi: 95 }, slots: { cloak: 50 } };
    const { stats } = computeBuild(b, new Map([[50, worn]]), new Map());
    expect([stats.lock, stats.flee, stats.apDodge, stats.mpDodge, stats.apLoss, stats.mpLoss, stats.pushRes]).toEqual([14, 9, 40, 10, 10, 10, 40]);
    // The fight adds them by itself: the sheet it starts from keeps the lines of the gear only.
    const cat = { itemById: new Map([[50, worn]]), setById: new Map(), classBySlug: new Map() } as unknown as Catalog;
    const { aid } = sheetOf(b, cat);
    expect([aid.lock, aid.flee, aid.apDodge, aid.mpLoss]).toEqual([5, 0, 30, 0]);
    expect(aidOf(aid, 95)).toMatchObject({ lock: 14, flee: 9, apDodge: 40, mpLoss: 10 });
  });
  it("adds items at the chosen roll and set bonuses by pieces worn", () => {
    const b = { ...newBuild("a"), scrolls: false, slots: { ring1: 1, ring2: 2 } };
    const max = computeBuild(b, byId, SETS);
    expect(max.stats.vit).toBe(200 + 20 + 50);
    expect(max.stats.mp).toBe(4);
    expect(max.stats.ap).toBe(8);
    expect(max.sets).toEqual([{ id: 7, count: 2 }]);
    expect(computeBuild({ ...b, roll: "min" }, byId, SETS).stats.vit).toBe(100 + 10 + 50);
    expect(computeBuild({ ...b, roll: "avg" }, byId, SETS).stats.vit).toBe(150 + 15 + 50);
  });
  it("keeps negative effects and warns about level and duplicates", () => {
    const b = { ...newBuild("a"), level: 200, slots: { cloak: 3, hat: 4, ring1: 2, ring2: 2 } };
    const c = computeBuild(b, byId, SETS);
    expect(c.stats.range).toBe(-2);
    expect(c.warnings).toContain("level");
    expect(c.warnings).toContain("duplicate");
  });
  it("counts set bonuses the way the game does for the trophies that allow a single one", () => {
    // "Bonus de panoplies < 2": two pieces of a set are one bonus, three are two, and the sets add up.
    const pieces = [1, 2, 3].map((n) => item(20 + n, `P${n}`, (["hat", "cloak", "belt"] as const)[n - 1], [], { s: 8 }));
    const others = [item(31, "Q1", "boots", [], { s: 9 }), item(32, "Q2", "amulet", [], { s: 9 }), item(33, "T", "trophy", [], { q: [72, "<", 2] })];
    const all = new Map([...pieces, ...others].map((x) => [x.i, x]));
    const blocked = (slots: object) => computeBuild({ ...newBuild("a"), slots: { d1: 33, ...slots } }, all, new Map()).blocked;
    expect(blocked({ hat: 21, cloak: 22 })).toEqual([]);
    expect(blocked({ hat: 21, cloak: 22, belt: 23 })).toEqual([33]);
    expect(blocked({ hat: 21, cloak: 22, boots: 31, amulet: 32 })).toEqual([33]);
  });
  it("reads a characteristic condition on the whole build, without the item itself", () => {
    // The game's data asks for 3 950 Vitality on some weapons: points and scrolls alone never get there.
    const all = new Map([item(41, "Epee", "weapon", [[45, 300, 300]], { q: [45, ">", 299] }), item(42, "Coiffe", "hat", [[45, 200, 200]])].map((x) => [x.i, x]));
    expect(computeBuild({ ...newBuild("a"), slots: { weapon: 41 } }, all, new Map()).blocked).toEqual([41]);
    expect(computeBuild({ ...newBuild("a"), slots: { weapon: 41, hat: 42 } }, all, new Map()).blocked).toEqual([]);
  });
  it("prices capital points by steps", () => {
    const steps: [number, number][] = [[0, 1], [100, 2], [200, 3]];
    expect(capitalCost(steps, 50)).toBe(50);
    expect(capitalCost(steps, 150)).toBe(100 + 100);
    expect(capitalCost([[0, 3]], 10)).toBe(30);
  });
});

describe("share link", () => {
  it("round-trips a build, accents included", () => {
    const b = { ...newBuild("x"), name: "Crâ éclair", cls: "cra", slots: { amulet: 5, d6: 9 }, points: { vit: 0, wis: 0, str: 0, int: 0, cha: 400, agi: 3 }, note: "Test" };
    const back = decodeBuild(encodeBuild(b), "y");
    expect(back?.name).toBe("Crâ éclair");
    expect(back?.slots).toEqual({ amulet: 5, d6: 9 });
    expect(back?.points.cha).toBe(400);
    expect(back?.source).toBe("link");
  });
  it("refuses garbage", () => {
    expect(decodeBuild("not a code", "y")).toBeNull();
    expect(decodeBuild("e30", "y")).toBeNull();
  });
});

describe("parseItemList", () => {
  it("matches names without accents or case and fills the second ring slot", () => {
    const r = parseItemList("- anneau a\n2. ANNEAU B\nCape c x1\nObjet inconnu", ITEMS);
    expect(r.slots).toEqual({ ring1: 1, ring2: 2, cloak: 3 });
    expect(r.unknown).toEqual(["Objet inconnu"]);
  });
  it("reads names on one line, with their level", () => {
    const r = parseItemList("Anneau A (niv. 200), Anneau B niveau 50\tCape C - Lvl 12", ITEMS);
    expect(r).toEqual({ slots: { ring1: 1, ring2: 2, cloak: 3 }, unknown: [] });
  });
  it("refuses a third ring", () => {
    const r = parseItemList("Anneau A\nAnneau A\nAnneau A", ITEMS);
    expect(r.unknown).toHaveLength(1);
  });
  it("has six relic slots", () => expect(slotsFor("dofus")).toHaveLength(6));
});

describe("exos", () => {
  const base = { ...newBuild("a"), slots: { ring1: 1, ring2: 2, cloak: 3 } };
  const ap = (exo: ReturnType<typeof withExo>) => computeBuild({ ...base, exo }, byId, SETS).stats.ap;
  it("counts an exotic AP once, and never on an item that already gives AP", () => {
    expect(ap(undefined)).toBe(8);
    expect(ap({ ring2: "ap" })).toBe(9);
    expect(ap({ ring2: "ap", cloak: "ap" })).toBe(9);
    expect(ap({ ring1: "ap" })).toBe(8);
    expect(ap({ hat: "ap" })).toBe(8);
  });
  it("moves a bonus from one place to another, and takes it off", () => {
    const exo = withExo(withExo({ ring2: "ap" }, "ring1", "mp"), "cloak", "ap");
    expect(exo).toEqual({ ring1: "mp", cloak: "ap" });
    expect(withExo(exo, "cloak", null)).toEqual({ ring1: "mp" });
  });
  it("survives a share link, and drops what is not an exo", () => {
    expect(decodeBuild(encodeBuild({ ...base, exo: { cloak: "mp" } }), "z")?.exo).toEqual({ cloak: "mp" });
    expect(decodeBuild(encodeBuild({ ...base, exo: { cloak: "vit", nope: "ap", ring1: "ap", ring2: "ap" } as never }), "z")?.exo).toEqual({ ring1: "ap" });
    expect(decodeBuild(encodeBuild(base), "z")).not.toHaveProperty("exo");
  });
});

describe("capital points", () => {
  it("prices a characteristic by steps and finds the most that fits", () => {
    const agi = costOf(undefined, "agi");
    expect(capitalCost(agi, 300)).toBe(600);
    expect(pointsFor(costOf(undefined, "vit"), capitalAt(200) - capitalCost(agi, 300))).toBe(395);
    expect(pointsFor(agi, capitalAt(200) - 600)).toBe(231);
    expect(pointsFor(costOf(undefined, "wis"), 8)).toBe(2);
    expect(pointsFor(agi, -5)).toBe(0);
  });
});
