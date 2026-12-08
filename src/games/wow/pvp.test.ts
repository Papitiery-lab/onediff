import { describe, expect, it } from "vitest";
import { pvpUsage } from "./pvp";

const e = (rank: number, cls: string, spec: string) => ({ rank, name: `p${rank}`, realmSlug: "r", faction: "", rating: 2800 - rank, played: 0, won: 0, cls, spec });

describe("pvpUsage", () => {
  it("counts specs, orders by use and tiers by rank", () => {
    const r = pvpUsage([e(1, "Mage", "Fire"), e(2, "Mage", "Fire"), e(3, "Mage", "Fire"), e(4, "Priest", "Holy"), e(5, "Rogue", "Outlaw")]);
    expect(r[0]).toMatchObject({ cls: "Mage", spec: "Fire", n: 3, tier: "S" });
    expect(r[0].share).toBeCloseTo(0.6);
    expect(r.map((x) => x.tier)).toEqual(["S", "A", "B"]);
    expect(r[0].players[0].rank).toBe(1);
  });
  it("handles an empty ladder", () => expect(pvpUsage([])).toEqual([]));
});
