import { describe, expect, it } from "vitest";
import type { GameSummary } from "@/games/aoe4/aoe4world/types";
import short from "./__fixtures__/game-263557723-summary.json";
import long from "./__fixtures__/game-263552145-summary.json";
import { endStatuses, scoreboard, scoreCurves, STATUSES } from "./scoreboard";
import { mvp } from "./mvp";

const a = short as unknown as GameSummary;
const b = long as unknown as GameSummary;

describe("end-of-game table", () => {
  it("takes the score and its four parts from the summary", () => {
    const me = scoreboard(a).find((r) => r.name === "Papitiery")!;
    expect(me.scores).toEqual({ total: 2082, military: 577, economy: 730, technology: 295, society: 480 });
    expect(me.feudalAt).toBe(245);
    expect(me.won).toBe(false);
    expect(me.kills).toBe(16);
  });
});

describe("scores over time", () => {
  it("gives every player every curve on the same 20 s clock", () => {
    const c = scoreCurves(b, () => 100);
    expect(c.timestamps.length).toBeGreaterThan(100);
    for (const p of c.players) {
      expect(p.total).toHaveLength(c.timestamps.length);
      expect(p.army).toHaveLength(c.timestamps.length);
    }
    expect(Math.max(...c.players[0].army)).toBeGreaterThan(0);
  });

  it("leaves the army value out without unit costs", () => {
    expect(scoreCurves(a).players[0].army).toEqual([]);
  });
});

describe("end-of-game statuses", () => {
  for (const [name, s] of [["2v2 short", a], ["2v2 long", b]] as const) {
    it(`gives each player one status, all different, MVP first (${name})`, () => {
      const st = endStatuses(s);
      expect(st.size).toBe(s.players.length);
      const ids = [...st.values()].map((x) => x.id);
      expect(ids.every((id) => STATUSES.includes(id))).toBe(true);
      expect(new Set(ids.filter((id) => id !== "support")).size).toBe(ids.filter((id) => id !== "support").length);
      expect(st.get(mvp(s)!.profileId)!.id).toBe("mvp");
    });
  }
});
