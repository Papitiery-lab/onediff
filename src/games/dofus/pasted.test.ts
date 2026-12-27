import { describe, expect, it } from "vitest";
import classes from "./data/classes.json";
import items from "./data/items.json";
import meta from "./data/meta.json";
import sets from "./data/sets.json";
import starters from "./data/starters.json";
import { makeCatalog } from "./catalog-lite";
import { sampleFor } from "./components/gear-picker";
import type { GalleryBuild } from "./gallery";
import { capitalAt, capitalCost, costOf } from "./model";
import { pastedBuild } from "./pasted";

const cat = makeCatalog(items as never, sets as never, classes as never, meta as never);
const ours = starters as unknown as GalleryBuild[];

describe("pasted gear", () => {
  it("wears again every item of our own builds from their names", () => {
    for (const b of ours) {
      const text = Object.values(b.slots).map((id) => cat.itemById.get(id)!.n).join("\n");
      const r = pastedBuild(text, cat, "iop", "x");
      expect(r.unknown, b.id).toEqual([]);
      expect(r.worn).toBe(Object.keys(b.slots).length);
    }
  });
  it("puts the points in what the gear raises most, within the budget", () => {
    const b = ours.find((x) => x.id === "o-damage-int-200")!;
    const r = pastedBuild(Object.values(b.slots).map((id) => cat.itemById.get(id)!.e).join(", "), cat, "iop", "x");
    expect(r.main).toBe("int");
    expect(capitalCost(costOf(cat.classBySlug.get("iop"), "int"), r.build!.points.int)).toBeLessThanOrEqual(capitalAt(200));
    expect(r.build!.points.int).toBeGreaterThan(300);
  });
  it("makes nothing out of unknown names", () => expect(pastedBuild("bonjour", cat, "iop", "x").build).toBeNull());
  it("has a sample of each element for every class", () => {
    for (const c of cat.classes) for (const cap of ["str", "int", "cha", "agi"] as const) expect(sampleFor(ours, c.s, cap)?.mode?.el).toEqual([cap]);
    expect(sampleFor(ours, "sacrieur", "agi")?.cls).toBe("sacrieur");
  });
});
