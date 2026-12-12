import { describe, expect, it, vi } from "vitest";

vi.mock("@/games/aoe4/aoe4world/client", () => ({
  getAgeupStats: async () => ({
    civs: [{ civ: "french", games: 10000, winRate: 50, feudal: 250, castle: 800, imperial: null }],
    byLandmark: [
      { civ: "french", games: 5000, winRate: 49, feudal: 250, castle: 800, imperial: null, landmark: 1 },
      { civ: "french", games: 3000, winRate: 53, feudal: 250, castle: 800, imperial: null, landmark: 2 },
    ],
    landmarks: [
      { pbgid: 1, name: "Chamber of Commerce", civs: ["french"], newAge: 2 },
      { pbgid: 2, name: "Guild Hall", civs: ["french"], newAge: 2 },
    ],
  }),
  getAgeupDistribution: async () => [],
  getAgeupMatchups: async () => [{ opponent: "english", games: 900, winRate: 55 }],
}));

import { planAdvice } from "./plan-advice";

describe("plan advice", () => {
  it("names the match-up win rate and the landmark that wins more than the most played one", async () => {
    const lines = await planAdvice("french", ["english"], "fr");
    expect(lines[0]).toContain("55 %");
    expect(lines[1]).toContain("Chamber of Commerce");
    expect(lines[1]).toContain("Guild Hall gagne plus");
  });

  it("lists the win rate against each enemy civilization in a team game", async () => {
    const lines = await planAdvice("french", ["english", "english"], "fr");
    expect(lines.filter((l) => l.includes("English") || l.includes("Anglais"))).toHaveLength(1);
  });

  it("works without an opponent", async () => {
    const lines = await planAdvice("french", [], "en");
    expect(lines.every((l) => !l.includes("Against"))).toBe(true);
    expect(lines[0]).toContain("Feudal landmark");
  });
});
