import { describe, expect, it } from "vitest";
import classesJson from "./data/classes.json";
import itemsJson from "./data/items.json";
import setsJson from "./data/sets.json";
import type { Catalog } from "./catalog-lite";
import { spellRows } from "./compare-spells";
import { newBuild, type Build, type ClassInfo, type Item, type ItemSet } from "./model";

const items = itemsJson as unknown as Item[];
const classes = classesJson as unknown as ClassInfo[];
const cat = { items, classes, itemById: new Map(items.map((i) => [i.i, i])), setById: new Map((setsJson as unknown as ItemSet[]).map((s) => [s.i, s])), classBySlug: new Map(classes.map((c) => [c.s, c])) } as unknown as Catalog;
const iop = (more: Partial<Build> = {}): Build => ({ ...newBuild("a"), cls: "iop", level: 200, points: { vit: 0, wis: 0, str: 300, int: 0, cha: 0, agi: 0 }, mode: { el: ["str"] } as Build["mode"], ...more });

describe("two builds, spell by spell", () => {
  it("says who hits harder on the same spells, and less on a target that resists", () => {
    const weak = iop({ points: { vit: 0, wis: 0, str: 100, int: 0, cha: 0, agi: 0 } });
    const r = spellRows(weak, iop(), cat, { resist: 0, passives: false });
    expect(r.rows.length).toBeGreaterThan(5);
    expect(r.gap).toBeGreaterThan(5);
    const earth = r.rows.find((x) => x.el === "earth")!;
    expect(earth.b).toBeGreaterThan(earth.a!);
    const hard = spellRows(weak, iop(), cat, { resist: 50, passives: false }).rows.find((x) => x.spell.id === earth.spell.id)!;
    expect(hard.b! / earth.b!).toBeCloseTo(0.5, 1);
  });
  it("counts the passives only when asked", () => {
    const vulbis = iop({ slots: { d1: 6980 } });
    expect(spellRows(iop(), vulbis, cat, { resist: 0, passives: false }).gap).toBe(0);
    expect(spellRows(iop(), vulbis, cat, { resist: 0, passives: true }).gap).toBeGreaterThanOrEqual(9);
  });
  it("keeps the spells of two classes apart", () => {
    const r = spellRows(iop(), iop({ cls: "cra" }), cat, { resist: 0, passives: false });
    expect(r.gap).toBeNull();
    expect(r.rows.every((x) => (x.a === null) !== (x.b === null))).toBe(true);
  });
});
