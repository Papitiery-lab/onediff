import { describe, expect, it } from "vitest";
import type { GameSummary } from "@/games/aoe4/aoe4world/types";
import { playerSplits } from "./player-split";
import fixture from "./__fixtures__/game-263552145-summary.json";

describe("playerSplits", () => {
  const summary = fixture as unknown as GameSummary;
  const splits = playerSplits(summary, () => 100);
  it("splits every player and keeps the parts equal to the total", () => {
    expect(splits).toHaveLength(summary.players.length);
    for (const s of splits) {
      expect(s.army + s.eco + s.other + s.unspent).toBe(s.total);
      expect(s.army).toBeGreaterThanOrEqual(0);
    }
  });
  it("estimates the value killed from the kill count", () => {
    for (const s of splits) if (s.kills > 0 && s.lostValue > 0) expect(s.efficiency).not.toBeNull();
  });
});
