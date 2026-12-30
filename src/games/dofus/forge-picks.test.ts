import { describe, expect, it } from "vitest";
import itemsJson from "./data/items.json";
import passivesJson from "./data/passives.json";
import setsJson from "./data/sets.json";
import { DEFAULT_OPTIONS, freshDraft, place, preset, weighed, type Draft } from "./forge";
import { ban, bannedOf, byName, dofusTiles, familyOf, keepFrom, LEGENDARY, pieceLines, toggleMissing } from "./forge-picks";
import { newBuild, type Item, type ItemSet } from "./model";
import { solveAll } from "./solver";

const items = itemsJson as unknown as Item[];
const byId = new Map(items.map((i) => [i.i, i]));
const named = (n: string) => items.find((i) => i.n === n)!;
const PURPLE = named("Dofus Pourpre");
const CROWN = byId.get(20359)!;

describe("left out", () => {
  it("knows every legendary piece", () => {
    const real = items.filter((i) => String(i.i) in passivesJson && !["dofus", "prysma", "trophy"].includes(i.k)).map((i) => i.i);
    expect([...LEGENDARY].sort()).toEqual(real.sort());
  });
  it("gathers names, families and missing Dofus, but never a kept piece", () => {
    const d: Draft = { ...place(freshDraft("a"), CROWN)!, banned: [1], missing: [PURPLE.i], avoid: ["legendary", "trophy"] };
    const out = bannedOf(d, items);
    expect([out.has(1), out.has(PURPLE.i), out.has(20360), out.has(CROWN.i)]).toEqual([true, true, true, false]);
    expect(items.filter((i) => i.k === "trophy").every((i) => out.has(i.i))).toBe(true);
    expect(items.filter((i) => i.k === "prysma").some((i) => out.has(i.i))).toBe(false);
  });
  it("the last thing done wins: leaving out a kept piece frees it, keeping it allows it again", () => {
    const kept = place(freshDraft("a"), PURPLE)!;
    const out = ban(kept, PURPLE.i);
    expect([out.kept, out.build.slots.d1, out.banned]).toEqual([[], undefined, [PURPLE.i]]);
    const missing = toggleMissing(kept, [PURPLE.i]);
    expect([missing.kept, missing.missing]).toEqual([[], [PURPLE.i]]);
    const back = place({ ...missing, banned: [PURPLE.i] }, PURPLE)!;
    expect([back.kept, back.missing, back.banned]).toEqual([["d1"], [], []]);
  });
  it("shows each Dofus once, and marks its two versions together", () => {
    const tiles = dofusTiles(items);
    expect(new Set(tiles.map((x) => x.it.n)).size).toBe(tiles.length);
    const vulbis = tiles.find((x) => x.it.n === "Dofus Vulbis")!;
    expect(vulbis.ids).toHaveLength(2);
    const d = toggleMissing(freshDraft("a"), vulbis.ids);
    expect(d.missing).toEqual(vulbis.ids);
    expect(toggleMissing(d, vulbis.ids).missing).toEqual([]);
  });
  it("the search respects all of it", () => {
    const d: Draft = { ...freshDraft("a"), avoid: ["legendary", "prysma", "trophy"], missing: dofusTiles(items).slice(0, 10).flatMap((x) => x.ids) };
    const out = bannedOf(d, items);
    const [r] = solveAll({ level: 200, roll: "max", scrolls: true, plan: { element: "int", vit: 100 }, locked: {}, mage: DEFAULT_OPTIONS.mage, banned: out, objectives: weighed(preset("support", ["int", "cha"])), items, byId, setsById: new Map((setsJson as unknown as ItemSet[]).map((s) => [s.i, s])), generations: 40, population: 60, seed: 3 });
    const worn = Object.values(r.slots) as number[];
    expect(worn.length).toBeGreaterThan(10);
    expect(worn.filter((i) => out.has(i) || familyOf(byId.get(i)!))).toEqual([]);
  }, 30_000);
});

describe("kept", () => {
  it("takes a piece of a saved build with its magecraft, on a free place", () => {
    const [a, b] = items.filter((i) => i.k === "ring" && !i.u);
    const from = { ...newBuild("s"), slots: { ring1: a.i }, exo: { ring1: "ap" as const } };
    const d = keepFrom(place(freshDraft("a"), b, "ring1")!, from, "ring1", a)!;
    expect(d.build.slots).toEqual({ ring1: b.i, ring2: a.i });
    expect([d.kept, d.build.exo]).toEqual([["ring1", "ring2"], { ring2: "ap" }]);
    expect(keepFrom(d, from, "ring1", items.filter((i) => i.k === "ring" && !i.u)[2])).toBeNull();
  });
  it("shows a worn piece with its magecraft, and any other as the game writes it", () => {
    const vit = (l: ReturnType<typeof pieceLines>) => l.find((e) => e[0] === 9)![2];
    const plain = newBuild("a");
    expect(vit(pieceLines(CROWN, "hat", { ...plain, rune: { hat: "t9" } }))).toBe(vit(pieceLines(CROWN, "hat", plain)) + 100);
    expect(pieceLines(CROWN, "hat", { ...plain, hand: { hat: [[9, 7]] } }).find((e) => e[0] === 9)!.slice(1)).toEqual([7, 7]);
  });
  it("finds an item by its name, accents or not", () => {
    expect(byName(items, "helsephine", "fr")[0].n).toBe("Amour d'Helséphine");
    expect(byName(items, "crimson dofus", "en")[0].i).toBe(PURPLE.i);
    expect(byName(items, "a", "fr")).toEqual([]);
    expect(byName(items, "dofus", "fr")).toHaveLength(6);
  });
});
