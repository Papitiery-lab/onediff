import { describe, expect, it } from "vitest";
import { titlesFor } from "./titles";
import type { RawMatch, RawParticipant } from "../riot/match";

const p = (o: Partial<RawParticipant>) =>
  ({ puuid: "x", teamId: 100, win: true, kills: 2, deaths: 3, assists: 4, totalMinionsKilled: 100, neutralMinionsKilled: 0, totalDamageDealtToChampions: 10000, visionScore: 10, ...o }) as RawParticipant;
const game = (ps: RawParticipant[], duration = 1800) => ({ metadata: { matchId: "m" }, info: { gameDuration: duration, participants: ps } }) as unknown as RawMatch;

describe("lol titles", () => {
  it("gives the butcher to the top killer", () => {
    const me = p({ puuid: "me", kills: 14, deaths: 4 });
    expect(titlesFor(game([me, p({ puuid: "b", teamId: 200, kills: 5 })]), me, "fr").map((t) => t.id)).toContain("butcher");
  });
  it("gives nothing for a remake", () => {
    const me = p({ puuid: "me", kills: 14 });
    expect(titlesFor(game([me], 120), me, "en")).toEqual([]);
  });
});
