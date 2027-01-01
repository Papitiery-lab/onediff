import { describe, expect, it } from "vitest";
import { CATALOG } from "./catalog";
import { FOES, rivalBuild } from "./components/fight-builds";
import { wearable } from "./gallery";
import { fitsSlot, SLOT_IDS } from "./model";
import { heroOf, randomFoe } from "./poutch/setup";
import { RIVALS, rivalsOf } from "./rivals";

describe("the gears of the computer", () => {
  it("gives every class one to three of them, seen in a video but for three of ours", () => {
    for (const c of CATALOG.classes) {
      const l = rivalsOf(c.s);
      expect([c.s, l.length > 0 && l.length <= 3]).toEqual([c.s, true]);
      expect(rivalBuild(c.s, CATALOG)).toBe(l[0].id);
    }
    expect(new Set(RIVALS.map((b) => b.id)).size).toBe(RIVALS.length);
    expect(RIVALS.filter((b) => !b.source).map((b) => b.id)).toEqual(["r-1diff-cra-air", "r-1diff-pandawa-eau", "r-1diff-pandawa-air"]);
    for (const b of RIVALS.filter((b) => b.source)) expect((b.source as { url: string }).url).toMatch(/v=[\w-]{11}$/);
  });
  it("can all be worn, every place filled", () => {
    for (const b of RIVALS) {
      const cls = CATALOG.classBySlug.get(b.cls)!;
      expect([b.id, wearable(b, CATALOG.itemById, CATALOG.setById, cls)]).toEqual([b.id, null]);
      for (const s of SLOT_IDS) if (b.slots[s] != null) expect([b.id, s, fitsSlot(CATALOG.itemById.get(b.slots[s]!)!, s)]).toEqual([b.id, s, true]);
      // A pet or a mount, never both.
      expect([b.id, Object.values(b.slots).filter((x) => x != null).length]).toEqual([b.id, 16]);
    }
  });
  it("starts every class with the same means", () => {
    const map = new Map(RIVALS.map((b) => [b.id, b]));
    for (const b of RIVALS) {
      const { ap, mp, life } = heroOf({ cls: b.cls, buildId: b.id }, map, CATALOG, false).sheet;
      expect([b.id, ap, mp >= 5, life > 4300]).toEqual([b.id, 12, true, true]);
      // What a real Kolizeum player wears: Ocre, Ivoire, Argenté Scintillant.
      for (const id of [7754, 7115, 20286]) expect([b.id, Object.values(b.slots)]).toEqual([b.id, expect.arrayContaining([id])]);
    }
    // One in seven wears a piece that refuses a sixth MP.
    expect(RIVALS.filter((b) => heroOf({ cls: b.cls, buildId: b.id }, map, CATALOG, false).sheet.mp < 6).length).toBeLessThanOrEqual(5);
  });
  it("dresses an opponent drawn at random, the Cra as well, and ours at lower levels", () => {
    for (const cls of ["cra", "iop"]) expect(randomFoe(FOES, [cls], 200, "", () => 0.99).buildId).toMatch(/^r-/);
    expect(randomFoe(FOES, ["iop"], 100, "", () => 0).buildId).not.toMatch(/^r-/);
  });
});
