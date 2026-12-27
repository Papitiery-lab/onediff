import { describe, expect, it } from "vitest";
import classes from "./data/classes.json";
import items from "./data/items.json";
import sets from "./data/sets.json";
import starters from "./data/starters.json";
import { cleanBuild, type GalleryBuild } from "./gallery";
import { computeBuild, decodeBuild, encodeBuild, newBuild, type ClassInfo, type Item, type ItemSet } from "./model";
import { cleanMode, elementsOf, hasTags, modeOf } from "./modes";

const byId = new Map((items as unknown as Item[]).map((i) => [i.i, i]));
const setsById = new Map((sets as unknown as ItemSet[]).map((s) => [s.i, s]));

describe("play modes", () => {
  it("reads mono, bi and multi element builds from the stats", () => {
    expect(elementsOf({ str: 100, int: 100, cha: 100, agi: 100 })).toEqual([]);
    expect(modeOf(undefined, { agi: 1100, str: 400 })).toMatchObject({ el: ["agi"], spread: "mono" });
    expect(modeOf(undefined, { agi: 700, str: 800 })).toMatchObject({ el: ["str", "agi"], spread: "bi" });
    expect(modeOf(undefined, { agi: 500, str: 500, int: 480, cha: 100 }).spread).toBe("multi");
  });
  it("finds the element 1DIFF's own builds were made for", () => {
    for (const b of starters as unknown as (GalleryBuild & { element: string })[]) {
      const cls = (classes as unknown as ClassInfo[]).find((c) => c.s === b.cls);
      expect([b.id, elementsOf(computeBuild({ note: "", ...b, source: undefined }, byId, setsById, cls).stats)[0]]).toEqual([b.id, b.element]);
    }
  });
  it("lets the player correct the elements, and filters on several tags at once", () => {
    const m = modeOf({ el: ["agi", "int"], st: ["tank"] }, { agi: 1100 });
    expect(m.spread).toBe("bi");
    expect(hasTags(m, ["bi", "int", "tank"])).toBe(true);
    expect(hasTags(m, ["mono"])).toBe(false);
    expect(hasTags(m, ["push"])).toBe(false);
  });
  it("keeps the mode in a share link and in a public build, known values only", () => {
    const mode = { el: ["agi" as const], st: ["removal" as const] };
    const b = { ...newBuild("x"), name: "A", mode };
    expect(decodeBuild(encodeBuild(b), "y")?.mode).toEqual(mode);
    expect(cleanBuild({ ...b, mode: { el: ["agi", "moon"], st: ["removal", "<b>"] } })?.mode).toEqual(mode);
    expect(cleanMode({ el: "agi" })).toBeUndefined();
  });
});
