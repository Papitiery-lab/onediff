import { describe, expect, it } from "vitest";
import type { GameSummary } from "@/games/aoe4/aoe4world/types";
import summary from "./__fixtures__/game-263557723-summary.json";
import { analyzeGame } from "./aoe4";

// Real 2v2 game on The Pit (2 Dec 2026), Papitiery as Jin Dynasty, loss.
const game = summary as unknown as GameSummary;

describe("analyzeGame", () => {
  const result = analyzeGame(game, 8916202)!;

  it("finds the player", () => {
    expect(result.player.name).toBe("Papitiery");
  });

  it("reads age-up times", () => {
    expect(result.facts.feudalAt).toBe(245);
    expect(result.facts.castleAt).toBe(695);
    expect(result.facts.imperialAt).toBeNull();
  });

  it("counts produced villagers and kills", () => {
    expect(result.facts.villagersBuilt).toBeGreaterThan(10);
    expect(result.facts.kills).toBe(16);
    expect(result.facts.losses).toBe(13);
  });

  it("keeps only neutral landmarks: every verdict comes from the Top 3 (09/12)", () => {
    expect(result.findings.length).toBeGreaterThan(0);
    expect(result.findings.every((f) => f.kind === "info")).toBe(true);
  });

  it("returns null for a player not in the game", () => {
    expect(analyzeGame(game, 1)).toBeNull();
  });
});
