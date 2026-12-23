import { describe, expect, it } from "vitest";
import { offeredFloors, pvpUsage, withFloor } from "./pvp";

const e = (rank: number, cls: string, spec: string) => ({ rank, name: `p${rank}`, realmSlug: "r", faction: rank % 2 ? "HORDE" : "ALLIANCE", rating: 2800 - rank, played: 100, won: 60, cls, spec });

describe("pvpUsage", () => {
  it("counts specs, orders by use and tiers by rank", () => {
    const r = pvpUsage([e(1, "Mage", "Fire"), e(2, "Mage", "Fire"), e(3, "Mage", "Fire"), e(4, "Priest", "Holy"), e(5, "Rogue", "Outlaw")]);
    expect(r[0]).toMatchObject({ cls: "Mage", spec: "Fire", n: 3, tier: "S" });
    expect(r[0].share).toBeCloseTo(0.6);
    expect(r.map((x) => x.tier)).toEqual(["S", "A", "B"]);
    expect(r[0].players[0].rank).toBe(1);
  });
  it("handles an empty ladder", () => expect(pvpUsage([])).toEqual([]));
  it("computes win rate and faction split", () => {
    const [m] = pvpUsage([e(1, "Mage", "Fire"), e(2, "Mage", "Fire")]);
    expect(m.games).toBe(200);
    expect(m.winRate).toBeCloseTo(0.6);
    expect(m.horde).toBeCloseTo(0.5);
  });
  it("hides a win rate built on too few games", () => {
    const [m] = pvpUsage([{ ...e(1, "Mage", "Fire"), played: 10, won: 9 }]);
    expect(m.winRate).toBeNull();
  });
  it("filters by rating floor", () => {
    const u = pvpUsage([e(1, "Mage", "Fire"), e(500, "Priest", "Holy")]);
    const f = withFloor({ players: 2, minRating: 2300, specs: u }, 2500);
    expect(f.specs.map((s) => s.spec)).toEqual(["Fire"]);
    expect(f.players).toBe(1);
  });
  it("offers only floors that cut the sample", () => {
    const list = Array.from({ length: 60 }, (_, i) => ({ ...e(i + 1, "Mage", "Fire"), rating: 2500 + i * 10 }));
    const specs = pvpUsage(list);
    // sample from 2500 to 3090: nothing at or under 2500 is offered, and a floor must keep 20 players
    expect(offeredFloors({ minRating: 2500, specs })).toEqual([2600, 2800]);
  });
});
