import { describe, expect, it } from "vitest";
import itemsJson from "./data/items.json";
import passivesJson from "./data/passives.json";
import setsJson from "./data/sets.json";
import { browse, freshDraft, place, planOf, preset, raise, readDraft, remove, toggleKeep, weighed, wear, withClass, withElement, type Draft } from "./forge";
import { computeBuild, newBuild, STAT_KEYS, type Item, type ItemSet } from "./model";
import { PASSIVE_RULES, passivesFor } from "./passives";
import { distributePoints, type SolvedBuild } from "./solver";

const items = itemsJson as unknown as Item[];
const byId = new Map(items.map((i) => [i.i, i]));
const setsById = new Map((setsJson as unknown as ItemSet[]).map((s) => [s.i, s]));
const of = (k: Item["k"], n = 0) => items.filter((i) => i.k === k && i.l <= 200)[n];
const solved = (slots: SolvedBuild["slots"]): SolvedBuild => ({ slots, score: 0, unmet: [], stats: {}, blocked: [], sets: [] });

describe("placing items", () => {
  it("keeps what the player places, and lets go of its old magecraft", () => {
    const hat = of("hat");
    let d: Draft = { ...freshDraft("a"), build: { ...newBuild("a"), slots: { hat: of("hat", 1).i }, exo: { hat: "ap" }, draco: { hat: "str>agi" }, rune: { hat: "t9" } } };
    d = place(d, hat)!;
    expect(d.build.slots.hat).toBe(hat.i);
    expect(d.kept).toEqual(["hat"]);
    expect([d.build.exo, d.build.draco, d.build.rune]).toEqual([{}, {}, {}]);
  });
  it("replaces a proposed ring before refusing, and refuses when both are kept", () => {
    const [a, b, c, e] = [0, 1, 2, 3].map((n) => of("ring", n));
    let d: Draft = { ...freshDraft("a"), build: { ...newBuild("a"), slots: { ring1: a.i, ring2: b.i } }, kept: ["ring1"] };
    d = place(d, c)!;
    expect(d.build.slots).toEqual({ ring1: a.i, ring2: c.i });
    expect(place(d, e)).toBeNull();
  });
  it("a mount takes the pet's place", () => {
    const d = place(place(freshDraft("a"), of("pet"))!, of("mount"))!;
    expect(d.build.slots.pet).toBeUndefined();
    expect(d.kept).toEqual(["mount"]);
  });
  it("placing an excluded item allows it again, removing frees its place", () => {
    const hat = of("hat");
    const d = place({ ...freshDraft("a"), banned: [hat.i] }, hat)!;
    expect(d.banned).toEqual([]);
    expect(remove(d, "hat")).toMatchObject({ kept: [], build: { slots: {} } });
    expect(toggleKeep(d, "hat").kept).toEqual([]);
  });
});

describe("browsing proposals", () => {
  it("only shows the ones that hold every kept piece", () => {
    const r = [solved({ hat: 1, belt: 2 }), solved({ hat: 1, belt: 3 }), solved({ hat: 4, belt: 2 })];
    const build = wear(newBuild("a"), r[0]);
    expect(browse(r, { build, kept: [] })).toMatchObject({ at: 0, list: { length: 3 } });
    expect(browse(r, { build, kept: ["hat"] }).list).toEqual([r[0], r[1]]);
    expect(browse(r, { build: { ...build, slots: { hat: 9 } }, kept: ["hat"] })).toEqual({ list: [], at: -1 });
  });
});

describe("goals and points", () => {
  it("weighs a point of each stat by what it is worth", () => {
    const [agi, air, vit] = weighed([...preset("element", "agi").slice(2, 4), { ...preset("tank", "agi")[2], stat: "vit" }]).map((o) => o.weight);
    expect([agi, air]).toEqual([2, 15]);
    expect(vit).toBeCloseTo(0.6);
  });
  it("recognises points spent automatically", () => {
    const plan = { element: "agi" as const, vit: 150 };
    const b = { ...newBuild("a"), points: distributePoints(200, undefined, plan) };
    expect(planOf(b)).toEqual(plan);
    expect(planOf({ ...b, points: { ...b.points, wis: 3 } })).toBeNull();
  });
  it("reads a draft back, and survives a broken one", () => {
    const d = place(freshDraft("a"), of("hat"))!;
    expect(readDraft(JSON.stringify(d), "b")).toEqual({ ...d, build: { ...d.build, exo: undefined } });
    expect(readDraft("{oops", "b")).toBeNull();
    expect(readDraft(JSON.stringify({ build: { slots: {} }, options: { mage: { over: true } } }), "b")?.options.mage).toMatchObject({ over: true, transcend: true, exo: { max: 3 } });
  });
});

describe("passives", () => {
  it("only rules for real items with a text, on known stats", () => {
    for (const [id, r] of Object.entries(PASSIVE_RULES)) {
      expect(byId.has(Number(id)), id).toBe(true);
      expect(passivesJson).toHaveProperty(id);
      for (const [k] of r.s) expect(STAT_KEYS).toContain(k);
      expect(r.def).toBeLessThanOrEqual(r.max);
    }
  });
  it("adds to the totals on top of the gear cap, only for worn items and families asked for", () => {
    const o = { dofus: true, legendary: false, stacks: { 694: 8 } };
    const worn = [694, 7754, 20358].map((i) => byId.get(i)!);
    const passives = passivesFor(worn, o);
    expect(passives).toEqual({ 694: 8, 7754: 1 });
    const b = { ...newBuild("a"), slots: { d1: 694, d2: 7754 } };
    const [off, on] = [b, { ...b, passives: { ...passives, 739: 5 } }].map((x) => computeBuild(x, byId, setsById).stats);
    expect([on.ap - off.ap, on.finalDmg - off.finalDmg]).toEqual([1, 8]);
  });
});

describe("the steps", () => {
  it("fills nothing in before a class, then a first style, and leaves the player's own goals alone", () => {
    const d = freshDraft("a");
    expect(d.objectives).toEqual([]);
    expect(withClass(d, "iop").objectives).toEqual(preset("mobile", "int"));
    const own = { ...d, objectives: preset("tank", "int") };
    expect(withClass(own, "iop").objectives).toBe(own.objectives);
  });
  it("another element takes the points and the goals with it", () => {
    const d = withElement({ ...freshDraft("a"), objectives: preset("element", "int") }, "agi");
    expect(d.plan).toEqual({ element: "agi", vit: 100 });
    expect(d.objectives).toEqual(preset("element", "agi"));
    const both = withElement({ ...freshDraft("a"), objectives: [raise("int", 2), raise("agi", 1)] }, "agi");
    expect(both.objectives.map((o) => o.stat)).toEqual(["agi"]);
  });
  it("forgets the goals an older version filled in without a class", () => {
    const old = { ...freshDraft("a"), objectives: preset("mobile", "int") };
    expect(readDraft(JSON.stringify(old), "b")!.objectives).toEqual([]);
    expect(readDraft(JSON.stringify(withClass(old, "iop")), "b")!.objectives).toHaveLength(4);
  });
});
