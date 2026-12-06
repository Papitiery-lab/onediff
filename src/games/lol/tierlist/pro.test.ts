import { describe, expect, it } from "vitest";
import saved from "./__fixtures__/leaguepedia-pro.json";
import { buildProData } from "./leaguepedia";
import { champKey, proTierList } from "./pro";

describe("pro tier list", () => {
  it("puts an always-banned champion high even with few picks", () => {
    const rows = proTierList(
      [
        { champion: "Ahri", role: "MIDDLE", games: 40, wins: 22 },
        { champion: "Akali", role: "MIDDLE", games: 5, wins: 2 },
        { champion: "Lux", role: "MIDDLE", games: 3, wins: 3 },
      ],
      new Map([["akali", 90]]),
      100,
    );
    expect(rows.map((r) => r.champion)).toEqual(["Akali", "Ahri", "Lux"]);
    expect(rows[0].presence).toBeCloseTo(0.95);
    expect(rows[0].tier).toBe("S+");
  });

  it("keeps a champion banned every game but never picked, in its usual role", () => {
    const rows = proTierList([], new Map([["kai'sa".replace(/'/g, ""), 10]]), 10, new Map([["kaisa", "BOTTOM"]]), new Map([["kaisa", "Kai'Sa"]]));
    expect(rows).toMatchObject([{ champion: "Kai'Sa", role: "BOTTOM", games: 0, presence: 1, tier: "S+" }]);
  });

  it("reads saved Leaguepedia answers: bans over drafted games only, off-role picks left out", () => {
    const d = buildProData(saved as never);
    expect(d.games).toBe(314);
    expect(d.draftGames).toBe(182);
    expect(d.tournaments[0]).toEqual({ name: "GG Arena by Teknosa Season 2", games: 41 });
    for (const r of d.rows) {
      expect(r.presence).toBeLessThanOrEqual(1);
      expect(r.games === 0 || r.games >= 1).toBe(true);
    }
    const jungle = d.rows.filter((r) => r.role === "JUNGLE");
    expect(jungle[0].tier).toBe("S+");
    // Each champion appears at most once per role.
    const keys = d.rows.map((r) => `${champKey(r.champion)}:${r.role}`);
    expect(new Set(keys).size).toBe(keys.length);
  });
});
