import { describe, expect, it } from "vitest";
import type { GameSummary } from "@/games/aoe4/aoe4world/types";
import summary from "./__fixtures__/game-263557723-summary.json";
import { ageRace, detectOpening, missingVillagers, playerTitles, scoreLeaders, teamDuel } from "./insights";

const s = summary as unknown as GameSummary;
const byName = (n: string) => s.players.find((p) => p.name === n)!;

describe("insights on a real 2v2", () => {
  it("detects an opening with a confidence for every player", () => {
    for (const p of s.players) {
      const o = detectOpening(p);
      expect(o.label.length).toBeGreaterThan(3);
      expect(o.confidence).toBeGreaterThanOrEqual(0);
      expect(o.confidence).toBeLessThanOrEqual(100);
    }
  });

  it("gives MVP on impact, from the winning side", () => {
    const t = playerTitles(s);
    expect(t.get(Number(byName("meftunroket").profileId))!.some((x) => x.id === "mvp")).toBe(true);
  });

  it("orders the age race fastest first", () => {
    const race = ageRace(s);
    expect(race[0].age).toBe("Féodal");
    const ts = race[0].entries.map((e) => e.at);
    expect(ts).toEqual([...ts].sort((a, b) => a - b));
  });

  it("counts missing villagers against one town center that never stops", () => {
    const m = missingVillagers(byName("Papitiery"));
    expect(m.count).toBeGreaterThan(0);
    expect(m.at).toBeLessThanOrEqual(s.duration);
  });

  it("finds leaders and sums the team duel", () => {
    expect(scoreLeaders(s)[0]).toMatchObject({ category: "Score total", name: "Papitiery", value: 2082 });
    expect(teamDuel(s, [1, 0])[0].values).toEqual([2082 + 1378, 2079 + 1370]);
  });
});
