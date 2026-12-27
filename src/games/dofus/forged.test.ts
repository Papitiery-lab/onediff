import { describe, expect, it } from "vitest";
import itemsJson from "./data/items.json";
import { freshDraft, place, remove, wear } from "./forge";
import { applyForge, canForge, cleanForged } from "./mage";
import { decodeBuild, encodeBuild, newBuild, type Effect, type Item } from "./model";
import { weaponOf } from "./poutch/spells";

const items = itemsJson as unknown as Item[];
const both = items.find((i) => i.k === "weapon" && i.w && canForge(i.f) && i.f.some((e) => e[0] === 223))!;
const other = items.find((i) => i.k === "weapon" && i.w && canForge(i.f) && i.i !== both.i)!;

describe("a weapon given another element", () => {
  it("turns neutral damage only, rounded down by the potion's rate, and leaves life steal alone", () => {
    const f: Effect[] = [[195, 21, 25], [223, 10, 12], [198, 5, 6]];
    expect(applyForge(f, { to: "agi", rate: 100 })).toEqual([[189, 21, 25], [223, 10, 12], [198, 5, 6]]);
    expect(applyForge(f, { to: "cha", rate: 68 })[0]).toEqual([214, 14, 17]);
    expect(applyForge(f)).toBe(f);
    expect(canForge([[198, 5, 6]])).toBe(false);
  });
  it("strikes in that element at the Poutch, critical hits included", () => {
    const [plain, air] = [weaponOf(both)!, weaponOf(both, { to: "agi", rate: 100 })!];
    plain.hits.forEach((h, i) => expect(air.hits[i]).toEqual(h.kind === "damage" && h.el === "n" ? { ...h, el: "a" } : h));
    expect(air.crit.map((h) => h.el)).toEqual(air.hits.map((h) => h.el));
  });
  it("travels with a share link, and nothing unknown gets in", () => {
    const b = { ...newBuild("a"), slots: { weapon: both.i }, forged: { to: "int" as const, rate: 68 as const } };
    expect(decodeBuild(encodeBuild(b), "x")!.forged).toEqual(b.forged);
    expect([cleanForged({ to: "wis", rate: 100 }), cleanForged({ to: "int", rate: 99 }), cleanForged(null)]).toEqual([undefined, undefined, undefined]);
  });
  it("stays on its weapon only", () => {
    const d = place(freshDraft("a"), both)!;
    const on = { ...d, build: { ...d.build, forged: { to: "agi" as const, rate: 100 as const } } };
    expect(remove(on, "weapon").build.forged).toBeUndefined();
    expect(place(on, other, "weapon")!.build.forged).toBeUndefined();
    const r = { slots: { weapon: both.i }, score: 0, unmet: [], stats: {}, blocked: [], sets: [] };
    expect(wear(on.build, r).forged).toEqual({ to: "agi", rate: 100 });
    expect(wear(on.build, { ...r, slots: { weapon: other.i } }).forged).toBeUndefined();
  });
});
