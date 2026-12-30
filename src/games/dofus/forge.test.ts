import { describe, expect, it } from "vitest";
import itemsJson from "./data/items.json";
import classesJson from "./data/classes.json";
import passivesJson from "./data/passives.json";
import setsJson from "./data/sets.json";
import { blankDraft, started, browse, changeClass, strongPoints, DEFAULT_OPTIONS, freshDraft, goal, inFight, mostOf, place, planOf, preset, PRESETS, raise, readDraft, remove, tally, toggleKeep, weighed, wear, withClass, elementsOf, nextDraft, presetOf, toggleElement, type Draft } from "./forge";
import { computeBuild, newBuild, STAT_KEYS, type ClassInfo, type Item, type ItemSet } from "./model";
import { PASSIVE_RULES, passivesFor } from "./passives";
import { distributePoints, solveAll, threeOf, type SolvedBuild } from "./solver";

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
    const w = Object.fromEntries(weighed([...["agi", "power", "dmg", "dmgAir", "crit", "vit", "ap"].map((k) => raise(k, 2))]).map((o) => [o.stat, o.weight]));
    // On a spell of about 35 base damage, one flat damage hits like three points of the element, and Power like the element itself.
    expect([w.agi, w.power, w.dmg, w.dmgAir, w.crit]).toEqual([2, 2, 6, 6, 6]);
    expect(w.vit).toBeCloseTo(0.4);
    expect(w.ap).toBe(200);
  });
  it("never trades range or critical chance below a bare character", () => {
    expect(weighed([raise("surv", 2)]).filter((o) => o.mode === "atLeast").map((o) => [o.stat, o.value, o.strict])).toEqual([["range", 0, false], ["crit", 0, false]]);
    expect(weighed([goal("range", 4), raise("crit", 1)])).toHaveLength(2);
  });
  it("gives every style some life, and counts Power with the element", () => {
    for (const p of PRESETS.filter((x) => x !== "empty")) expect(preset(p, "agi").map((o) => o.stat)).toContain("surv");
    for (const p of ["mobile", "damage"] as const) expect(preset(p, "agi").map((o) => o.stat)).toEqual(expect.arrayContaining(["agi", "power", "dmg", "dmgAir"]));
  });
  it("takes AP and MP seriously when they are to be raised, not only when a number is asked", () => {
    // One AP used to weigh as much as one point of Intelligence: "AP, as high as possible" came back with 9.
    const r = solveAll({ level: 200, roll: "max", scrolls: true, plan: { element: "int", vit: 100 }, locked: {}, mage: DEFAULT_OPTIONS.mage, banned: new Set(), objectives: weighed([raise("ap", 2), raise("mp", 2), raise("surv", 2), raise("int", 1)]), items, byId, setsById, generations: 80, population: 60, seed: 1 })[0];
    expect(r.stats.ap).toBeGreaterThanOrEqual(11);
    expect(r.stats.mp).toBeGreaterThanOrEqual(6);
  }, 30_000);
  it("comes to builds of the same worth whatever the draw", () => {
    const classes = classesJson as unknown as ClassInfo[];
    const locked = { ring1: items.find((i) => i.n === "Anneau de Brouce")!.i, boots: items.find((i) => i.n === "Bottes de Brouce")!.i };
    const run = (seed: number) => solveAll({ level: 200, roll: "max", scrolls: true, cls: classes.find((c) => c.s === "bellaphone"), plan: { element: "int", vit: 100 }, locked, mage: DEFAULT_OPTIONS.mage, banned: new Set(), objectives: weighed(preset("tank", "int")), items, byId, setsById, generations: 150, population: 120, seed })[0];
    const all = [1, 2, 3].map(run);
    const scores = all.map((r) => r.score);
    for (const r of all) expect([r.unmet, r.blocked]).toEqual([[], []]);
    expect(Math.min(...scores)).toBeGreaterThan(0.97 * Math.max(...scores));
  }, 30_000);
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
  it("plays several elements in the order chosen, and the points go to the first", () => {
    const one = { ...freshDraft("a"), objectives: preset("support", "int") };
    const two = toggleElement(one, "cha");
    expect(elementsOf(two)).toEqual(["int", "cha"]);
    expect(two.plan).toEqual({ element: "int", vit: 100 });
    expect(two.objectives).toEqual(preset("support", ["int", "cha"]));
    expect([two.objectives.find((o) => o.stat === "int")!.weight, two.objectives.find((o) => o.stat === "cha")!.weight]).toEqual([2, 1]);
    const swapped = toggleElement(two, "int");
    expect([elementsOf(swapped), swapped.plan, presetOf(swapped)]).toEqual([["cha"], { element: "cha", vit: 100 }, "support"]);
    expect(toggleElement(swapped, "cha")).toBe(swapped);
  });
  it("leaves goals changed by hand alone when an element comes or goes", () => {
    const mine = { ...freshDraft("a"), objectives: [goal("ap", 12), raise("int", 3), raise("dmgFire", 1)] };
    expect(presetOf(mine)).toBeNull();
    const two = toggleElement(mine, "agi");
    expect(two.objectives).toEqual([...mine.objectives, raise("agi", 2)]);
    expect(toggleElement(two, "int").objectives).toEqual([goal("ap", 12), raise("agi", 2)]);
    expect(toggleElement(two, "agi").objectives).toEqual(mine.objectives);
  });
  it("starts another build with the same exclusions and missing Dofus", () => {
    const d = { ...freshDraft("a"), banned: [1], avoid: ["trophy" as const], missing: [694], objectives: preset("tank", "int") };
    expect(nextDraft(d, "b")).toMatchObject({ banned: [1], avoid: ["trophy"], missing: [694], objectives: [], build: { id: "b" } });
  });
  it("starts a new build from nothing, away from the saved one, with the same level and settings", () => {
    const d = { ...withClass(place(freshDraft("a"), of("hat"))!, "iop"), banned: [1] };
    const n = blankDraft({ ...d, build: { ...d.build, level: 150, sex: "f" } }, "b");
    expect(n).toMatchObject({ banned: [1], objectives: [], kept: [], build: { id: "b", cls: "", level: 150, sex: "f", slots: {} } });
    expect([started(d), started(n)]).toEqual([true, false]);
  });
  it("reads a draft written before elements and exclusions existed", () => {
    const old = JSON.parse(JSON.stringify(place(freshDraft("a"), of("hat"))));
    for (const k of ["extra", "avoid", "missing"]) delete old[k];
    expect(readDraft(JSON.stringify(old), "b")).toMatchObject({ extra: [], avoid: [], missing: [] });
  });
  it("forgets the goals an older version filled in without a class", () => {
    const old = { ...freshDraft("a"), objectives: [goal("ap", 11), goal("mp", 6), raise("surv", 2), raise("int", 1)] };
    expect(readDraft(JSON.stringify(old), "b")!.objectives).toEqual([]);
    expect(readDraft(JSON.stringify(withClass(old, "iop")), "b")!.objectives).toHaveLength(4);
  });
});

describe("what the screen says", () => {
  it("counts only the goals with a number, never a stat to raise", () => {
    const goals = [goal("ap", 11), goal("mp", 6), raise("surv", 2), raise("int", 1)];
    expect(tally(goals, { ap: 11, mp: 5, vit: 4000, int: 900 })).toEqual({ n: 1, of: 2 });
    expect(tally([raise("int", 1)], { int: 900 })).toEqual({ n: 0, of: 0 });
  });
  it("asks for no more AP and MP than gear can give, old drafts included", () => {
    expect([mostOf("ap"), mostOf("mp"), mostOf("vit")]).toEqual([12, 6, undefined]);
    const old = { ...freshDraft("a"), objectives: [goal("ap", 14), goal("mp", 7), goal("vit", 4000)] };
    expect(readDraft(JSON.stringify(old), "b")!.objectives.map((o) => o.value)).toEqual([12, 6, 4000]);
  });
  it("tells what a Dofus adds in a fight from what the gear gives", () => {
    const gear = { ap: 12, mp: 6, range: 3 };
    expect(inFight({ ap: 13, mp: 6, range: 3 }, gear, "ap")).toEqual([12, 1]);
    expect(inFight({ ap: 13, mp: 6, range: 3 }, gear, "mp")).toBeNull();
    expect(inFight({ ap: 13, vit: 3000 }, gear, "vit")).toBeNull();
  });
  it("another class lets go of the old one's proposals, not of what the player keeps", () => {
    const [hat, belt] = [of("hat"), of("belt")];
    const base = withClass(freshDraft("a"), "iop");
    const d: Draft = { ...base, build: { ...base.build, name: "Mon Iop", slots: { hat: hat.i, belt: belt.i }, exo: { belt: "ap" }, draco: { hat: "str>agi" } }, kept: ["hat"] };
    const next = changeClass(d, "cra", "new");
    expect(next.build).toMatchObject({ id: "new", name: "", cls: "cra", slots: { hat: hat.i }, exo: {}, draco: { hat: "str>agi" } });
    expect(next).toMatchObject({ kept: ["hat"], objectives: d.objectives });
    expect(changeClass(d, "iop", "new")).toBe(d);
  });
  it("the first class chosen keeps the draft as it is", () => {
    const d = place(freshDraft("a"), of("hat"))!;
    expect(changeClass({ ...d, build: { ...d.build, name: "Duel" } }, "iop", "new").build).toMatchObject({ id: "a", name: "Duel", cls: "iop" });
  });
});

describe("what is shown of a search", () => {
  it("starts with three builds that differ, and says what each does best", () => {
    const like = (n: number[], stats = {}): SolvedBuild => ({ ...solved(Object.fromEntries(n.map((x, i) => [["hat", "cape", "belt", "boots", "amulet"][i], x]))), stats });
    const l = [like([1, 2, 3, 4, 5]), like([1, 2, 3, 4, 6]), like([1, 2, 3, 7, 6]), like([11, 12, 13, 14, 5]), like([21, 22, 23, 24, 25])];
    expect(threeOf(l)).toEqual([l[0], l[3], l[4]]);
    expect(threeOf(l.slice(0, 2))).toEqual(l.slice(0, 2));
    expect(strongPoints(like([1], { vit: 3000, ap: 12, crit: 40 }), [like([2], { vit: 2500, ap: 11, crit: 50 })]).map((x) => [x.stat, x.more])).toEqual([["ap", 1], ["vit", 500]]);
  });
});
