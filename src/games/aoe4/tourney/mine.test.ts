import { describe, expect, it } from "vitest";
import { standing } from "./mine";
import type { TourneyState } from "./store";

const base = (kind: TourneyState["config"]["kind"], n: number, extra: Partial<TourneyState> = {}): TourneyState => ({
  v: 1, config: { kind }, teamSize: 1, bestOf: 1, finalBestOf: 1, timer: 0, civBans: 0, mapPool: [],
  entrants: Array.from({ length: n }, (_, i) => ({ name: `P${i}`, userId: `u${i}`, profile: null })), started: true, results: {}, rooms: {}, ...extra,
});

describe("where an entrant stands in a tournament", () => {
  it("is upcoming before the start", () => {
    expect(standing(base("single", 4, { started: false }), 0)).toMatchObject({ phase: "upcoming", next: null, place: null });
  });

  it("gives the match to play now, its opponent and its room", () => {
    const s = base("single", 4, { rooms: { "W1-1": { room: "abcdefghij", host: 0 } } });
    const mine = standing(s, 0);
    expect(mine.phase).toBe("live");
    expect(mine.next).toMatchObject({ matchId: "W1-1", room: "abcdefghij" });
    expect(mine.next!.opponent).toMatch(/^P[1-3]$/);
    // No room opened yet for the other semi-final.
    const otherSide = [1, 2, 3].find((e) => standing(s, e).next?.matchId === "W1-2")!;
    expect(standing(s, otherSide).next).toMatchObject({ room: null });
  });

  it("waits after a win, is out after a loss in single elimination", () => {
    const s = base("single", 4, { results: { "W1-1": [1, 0] } });
    expect(standing(s, 0)).toMatchObject({ phase: "live", next: null, out: false, wins: 1 });
    const loser = [1, 2, 3].find((e) => standing(s, e).losses === 1)!;
    expect(standing(s, loser)).toMatchObject({ phase: "live", next: null, out: true });
  });

  it("gives the places once the title is decided", () => {
    const s = base("single", 4, { config: { kind: "single", thirdPlace: true }, results: { "W1-1": [1, 0], "W1-2": [1, 0], "W2-1": [0, 1] } });
    const places = [0, 1, 2, 3].map((e) => standing(s, e));
    expect(places.every((p) => p.phase === "done" && p.next === null)).toBe(true);
    expect(places.map((p) => p.place).filter((p) => p !== null).sort()).toEqual([1, 2]);
    // With the third-place match played, everyone has a place.
  });

  it("ranks a round robin from its final table", () => {
    const s = base("roundrobin", 3);
    const ids: string[] = [];
    for (let guard = 0; guard < 6; guard++) {
      const next = [0, 1, 2].map((e) => standing(s, e).next).find((n) => n);
      if (!next) break;
      ids.push(next.matchId);
      s.results[next.matchId] = [1, 0];
    }
    expect(ids).toHaveLength(3);
    expect([0, 1, 2].map((e) => standing(s, e).place).sort()).toEqual([1, 2, 3]);
  });
});
