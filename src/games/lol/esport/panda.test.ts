import { describe, expect, it } from "vitest";
import { RAW_MATCHES, RAW_TOURNAMENT } from "./__fixtures__/panda";
import { parsePandaMatch, parsePandaTournament } from "./panda";

describe("PandaScore LoL", () => {
  it("reads a played match: winner, score, logos, broadcast", () => {
    const r = parsePandaMatch(RAW_MATCHES[0])!;
    expect(r.m.teams).toEqual(["Team Alpha", "Team Beta"]);
    expect(r.m.winner).toBe(1);
    expect(r.m.score).toEqual([3, 1]);
    expect(r.m.stage).toBe("Grand final");
    expect(r.m.bestOf).toBe(5);
    expect(r.m.stream).toBe("https://www.twitch.tv/lec");
    expect(r.teams[0].logo).toBe("https://cdn.pandascore.co/t11.png");
  });
  it("keeps an upcoming match without winner and drops the generic stage", () => {
    const r = parsePandaMatch(RAW_MATCHES[1])!;
    expect(r.m.winner).toBe(0);
    expect(r.m.stage).toBe("");
  });
  it("drops cancelled matches", () => expect(parsePandaMatch(RAW_MATCHES[2])).toBeNull());
  it("reads a tournament with its winner", () => {
    const r = parsePandaTournament(RAW_TOURNAMENT)!;
    expect(r.t.winner).toBe("Team Alpha");
    expect(r.t.name).toBe("LEC Winter 2027 Playoffs");
    expect(r.t.start).toBe("2026-12-01");
    expect(r.teams).toHaveLength(2);
  });
});
