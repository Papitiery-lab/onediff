import { describe, expect, it } from "vitest";
import { compactUsage, parisDay } from "./pvp-history";

describe("pvp history", () => {
  it("keeps the shape of the meta without players, rounded", () => {
    const d = compactUsage({
      players: 100,
      minRating: 2100,
      specs: [{ cls: "Mage", spec: "Frost", n: 12, share: 0.123456, tier: "S", players: [{ name: "x" } as never], games: 400, winRate: 0.5234567, horde: null }],
    });
    expect(d.specs[0]).toEqual({ cls: "Mage", spec: "Frost", share: 0.1235, tier: "S", winRate: 0.5235, horde: null, games: 400 });
    expect(JSON.stringify(d)).not.toContain("players\":[");
  });
  it("gives the day in Paris", () => {
    expect(parisDay(new Date("2026-12-23T23:30:00Z"))).toBe("2026-12-24");
    expect(parisDay(new Date("2026-12-23T10:00:00Z"))).toBe("2026-12-23");
  });
});
