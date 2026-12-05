import { describe, expect, it } from "vitest";
import type { GameSummary } from "@/games/aoe4/aoe4world/types";
import summary from "./__fixtures__/game-263557723-summary.json";
import { matchupReport, STEP } from "./matchup";

const s = summary as unknown as GameSummary;
const id = (name: string) => Number(s.players.find((p) => p.name === name)!.profileId);

describe("your strategy against theirs, on a real 2v2", () => {
  const me = matchupReport(s, id("Papitiery"))!;
  const winner = matchupReport(s, id("FEDA"))!;

  it("follows both armies every 20 s over the whole game", () => {
    expect(me.armies[1].at - me.armies[0].at).toBe(STEP);
    expect(me.armies.at(-1)!.at).toBeLessThanOrEqual(s.duration);
    expect(me.armies.some((a) => a.theirs >= 2 * a.mine && a.theirs >= 40)).toBe(true);
    // Same game from the other side: the curves swap.
    expect(winner.armies.map((a) => a.mine)).toEqual(me.armies.map((a) => a.theirs));
  });

  it("finds the raid that cost the villagers", () => {
    const raid = me.fights.find((f) => f.kind === "raided")!;
    expect(raid.mine.villagers).toBeGreaterThanOrEqual(5);
    expect(winner.fights.find((f) => f.from === raid.from)!.kind).toBe("raiding");
  });

  it("judges a Castle climb under a much bigger army as too risky", () => {
    expect(me.me.opening.key).toBe("semi_fast_castle");
    const r = me.readings.find((x) => x.title.includes("sous pression"))!;
    expect(r.tone).toBe("bad");
    expect(r.detail).toMatch(/8 villageois/);
    expect(me.readings.some((x) => x.title.startsWith("Débordé"))).toBe(true);
  });

  it("tells the winner their army advantage paid off", () => {
    expect(winner.readings.find((x) => x.title.startsWith("Supériorité"))!.tone).toBe("good");
  });

  it("returns nothing for a player not in the game", () => {
    expect(matchupReport(s, 1)).toBeNull();
  });
});
