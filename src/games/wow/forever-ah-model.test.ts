import { describe, expect, it } from "vitest";
import { CAMPS, CATEGORIES, countCategories, houseId, matches, MODES, sortRows, splitMoney } from "./forever-ah-model";

describe("forever auction model", () => {
  it("maps camp and server type to 12 distinct houses, never the empty hardcore ones", () => {
    const ids = MODES.flatMap((m) => CAMPS.map((c) => houseId(c, m)));
    expect(new Set(ids).size).toBe(12);
    for (const bad of [112, 115, 118, 122]) expect(ids).not.toContain(bad);
  });
  it("files items by class, subclass and slot", () => {
    const sword = { cls: 2, sub: 7, inv: "WEAPON" };
    const helm = { cls: 4, sub: 1, inv: "HEAD" };
    expect(matches(sword, { cat: "weapon", sub: "sword1", slot: "" })).toBe(true);
    expect(matches(sword, { cat: "weapon", sub: "sword2", slot: "" })).toBe(false);
    expect(matches(helm, { cat: "armor", sub: "cloth", slot: "head" })).toBe(true);
    expect(matches(helm, { cat: "armor", sub: "cloth", slot: "legs" })).toBe(false);
    expect(matches(undefined, { cat: "armor", sub: "", slot: "" })).toBe(false);
    expect(matches(undefined, { cat: "", sub: "", slot: "" })).toBe(true);
  });
  it("counts per category and subcategory, and every subclass is filed at most once", () => {
    const m = countCategories([{ cls: 2, sub: 7, inv: "" }, { cls: 2, sub: 7, inv: "" }, { cls: 4, sub: 1, inv: "HEAD" }]);
    expect(m.get("weapon")).toBe(2);
    expect(m.get("weapon/sword1")).toBe(2);
    expect(m.get("armor/cloth")).toBe(1);
    for (const c of CATEGORIES) {
      const all = (c.subs ?? []).flatMap((s) => s.sub);
      expect(new Set(all).size).toBe(all.length);
    }
  });
  it("sorts and splits money", () => {
    const rows = [{ id: 1, min: 5, qty: 2, listings: 2 }, { id: 2, min: 9, qty: 8, listings: 8 }];
    expect(sortRows(rows, "prix", "asc")[0].id).toBe(1);
    expect(sortRows(rows, "offres", "desc")[0].id).toBe(2);
    expect(splitMoney(123456)).toEqual({ g: 12, s: 34, k: 56 });
  });
});
