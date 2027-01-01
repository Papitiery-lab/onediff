import { describe, expect, it } from "vitest";
import type { GameSummary } from "@/games/aoe4/aoe4world/types";
import { averagePlace, openingTally, titleTally } from "@/games/aoe4/aoe4world/player-stats";
import summary from "./__fixtures__/game-263557723-summary.json";
import { digestGame } from "./game-digest";
import { mvp } from "./mvp";

const s = summary as unknown as GameSummary;

describe("digestGame on a real 2v2", () => {
  const digests = s.players.map((p) => digestGame(s, Number(p.profileId))!);

  it("ranks each player inside the team", () => {
    expect(digests.map((d) => d.teamPlace?.size)).toEqual([2, 2, 2, 2]);
    expect(digests.map((d) => d.teamPlace!.place).sort()).toEqual([1, 1, 2, 2]);
  });

  it("keeps three army units at most, villagers out", () => {
    for (const d of digests) {
      expect(d.topUnits.length).toBeLessThanOrEqual(3);
      expect(d.topUnits.some((u) => /villager/.test(u.key))).toBe(false);
    }
  });

  it("names the MVP with the cost table it is given, like the game's analysis", () => {
    const asked: string[] = [];
    const costOf = (key: string) => (asked.push(key), 100);
    const withCosts = s.players.map((p) => digestGame(s, Number(p.profileId), null, costOf)!);
    expect(asked.length).toBeGreaterThan(0);
    const star = mvp(s, costOf)!.profileId;
    expect(s.players.map((p, i) => withCosts[i].titles.some((t) => t.id === "mvp"))).toEqual(s.players.map((p) => Number(p.profileId) === star));
  });

  it("gives one MVP in the game", () => {
    expect(digests.filter((d) => d.titles.some((t) => t.id === "mvp"))).toHaveLength(1);
  });

  it("returns null for a player not in the game", () => {
    expect(digestGame(s, 1)).toBeNull();
  });
});

describe("tallies over digests", () => {
  const samples = [
    { result: "win" as const, opening: { label: "Rush féodal" }, titles: [{ id: "mvp", label: "MVP", good: true }], teamPlace: { place: 1, size: 2 } },
    { result: "loss" as const, opening: { label: "Rush féodal" }, titles: [], teamPlace: { place: 2, size: 3 } },
    { result: "win" as const, opening: null, titles: [{ id: "mvp", label: "MVP", good: true }], teamPlace: null },
  ];
  it("counts openings, titles and the average place", () => {
    expect(openingTally(samples)).toEqual([{ key: "Rush féodal", games: 2, wins: 1, winRate: 50 }]);
    expect(titleTally(samples)[0]).toMatchObject({ id: "mvp", games: 2 });
    expect(averagePlace(samples)).toEqual({ place: 1.5, size: 2.5 });
  });
});

// Bug 05/12: the AoE IV home showed 62 and the game page 66 for the same game,
// because the list rating left the "Contres" axis out. Both must give the same mark.
import units from "@/games/aoe4/data/__fixtures__/units-counters.json";
import type { DataUnit } from "@/games/aoe4/data/counters";
import { compositionsByPhase } from "./compositions";
import { oneDiffRatings } from "./rating";

describe("digestGame rating", () => {
  it("is the mark of the game page when the units are known", () => {
    const game = summary as unknown as GameSummary;
    const u = units as unknown as DataUnit[];
    const page = oneDiffRatings(game, compositionsByPhase(game, u, 8916202)).find((r) => r.profileId === 8916202)!.score;
    expect(digestGame(game, 8916202, u)?.rating).toBe(page);
  });
});
