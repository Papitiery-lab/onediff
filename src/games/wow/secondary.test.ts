import { describe, expect, it } from "vitest";
import { averageSecondary, toSecondary } from "./secondary";

const raw = (crit: number, haste: number, mastery: number, vers: number, field = "rating_normalized") => ({
  melee_crit: { [field]: crit, value: 5 + crit / 100 }, spell_crit: { [field]: crit, value: 5 + crit / 100 },
  melee_haste: { [field]: haste, value: haste / 100 }, mastery: { [field]: mastery, value: mastery / 50 },
  versatility: vers, versatility_damage_done_bonus: vers / 100,
});

describe("toSecondary", () => {
  it("reads today's rating_normalized and the older rating", () => {
    const want = [{ key: "crit", rating: 400, pct: 9 }, { key: "haste", rating: 900, pct: 9 }, { key: "mastery", rating: 600, pct: 12 }, { key: "versatility", rating: 100, pct: 1 }];
    expect(toSecondary(raw(400, 900, 600, 100))).toEqual(want);
    expect(toSecondary(raw(400, 900, 600, 100, "rating"))).toEqual(want);
  });
  it("keeps a stat at zero but refuses a sheet that is missing one", () => {
    expect(toSecondary(raw(400, 900, 600, 0))?.[3].rating).toBe(0);
    expect(toSecondary({ ...raw(1, 2, 3, 4), mastery: undefined })).toBeNull();
    expect(toSecondary(null)).toBeNull();
  });
});

describe("averageSecondary", () => {
  it("orders by points, not by percentage, and says how often a stat comes first", () => {
    const a = averageSecondary([raw(400, 900, 600, 100), raw(400, 700, 800, 100), raw(400, 800, 700, 100)].map((x) => toSecondary(x)!));
    expect(a.map((x) => x.key)).toEqual(["haste", "mastery", "crit", "versatility"]);
    expect(a[0]).toMatchObject({ rating: 800, pct: 8 });
    expect(a[0].first).toBeCloseTo(2 / 3);
  });
  it("says nothing from too few players", () => {
    expect(averageSecondary([toSecondary(raw(1, 2, 3, 4))!])).toEqual([]);
  });
});
