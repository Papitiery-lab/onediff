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
    it(`gives every player at least one title, the MVP first (${name})`, () => {
      const st = endStatuses(s);
      expect(st.size).toBe(s.players.length);
      for (const list of st.values()) {
        expect(list.length).toBeGreaterThan(0);
        expect(list.every((x) => STATUSES.includes(x.id))).toBe(true);
        expect(new Set(list.map((x) => x.id)).size).toBe(list.length);
      }
      expect(st.get(mvp(s)!.profileId)![0].id).toBe("mvp");
      // Each measured title goes to the best of the game (ties share it), so it is never given twice as "best" unless tied.
      const bests = [...st.values()].flat().filter((x) => x.best && x.id !== "mvp");
      expect(bests.length).toBeGreaterThan(0);
    });
  }
});

describe("hero in defeat", () => {
  const flip = (s: GameSummary): GameSummary => ({
    ...s,
    players: s.players.map((p) => ({ ...p, result: p.result === "win" ? "loss" : p.result === "loss" ? "win" : p.result })),
  }) as GameSummary;
  for (const [name, s] of [["short", a], ["short, sides swapped", flip(a)], ["long", b], ["long, sides swapped", flip(b)]] as const) {
    it(`only goes to a losing player who beats the MVP (${name})`, () => {
      const st = endStatuses(s);
      const mine = mvp(s)!;
      for (const [id, list] of st) {
        const hero = list.find((x) => x.id === "hero");
        if (!hero) continue;
        expect(s.players.find((p) => Number(p.profileId) === id)!.result).toBe("loss");
        expect(hero.value).toBeGreaterThan(mine.points);
      }
    });
  }
});

describe("Cav enjoyer", () => {
  const keys = (p: GameSummary["players"][number]) => p.buildOrder.filter((x) => x.type === "Unit");
  it("goes to a player whose army is more than 90 % cavalry, and only to them", () => {
    const knight = (n: number) => ({ icon: "icons/units/knight_3", type: "Unit", finished: Array.from({ length: n }, (_, i) => 300 + i * 20), constructed: [], destroyed: [] });
    const spear = (n: number) => ({ icon: "icons/units/spearman_2", type: "Unit", finished: Array.from({ length: n }, (_, i) => 300 + i * 20), constructed: [], destroyed: [] });
    const players = b.players.map((p, i) => ({ ...p, buildOrder: [...p.buildOrder.filter((x) => x.type !== "Unit"), ...(i === 0 ? [knight(40), spear(2)] : [knight(10), spear(30)])] })) as unknown as GameSummary["players"];
    const st = endStatuses({ ...b, players } as unknown as GameSummary);
    const has = (i: number) => st.get(Number(players[i].profileId))!.some((x) => x.id === "cav");
    expect(has(0)).toBe(true);
    expect(has(1)).toBe(false);
    expect(keys(players[0]).length).toBe(2);
  });
});
