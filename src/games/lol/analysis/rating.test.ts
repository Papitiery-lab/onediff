import { describe, expect, it } from "vitest";
import type { RawMatch, RawParticipant } from "../riot/match";
import { mvpAndAce, rate, rateGame } from "./rating";

const p = (over: Partial<RawParticipant>): RawParticipant => ({
  puuid: "x", championId: 1, championName: "Annie", champLevel: 15, teamId: 100, teamPosition: "MIDDLE", win: true,
  kills: 5, deaths: 3, assists: 7, totalMinionsKilled: 200, neutralMinionsKilled: 10, goldEarned: 12000,
  totalDamageDealtToChampions: 20000, visionScore: 25, item0: 0, item1: 0, item2: 0, item3: 0, item4: 0, item5: 0, item6: 0,
  summoner1Id: 4, summoner2Id: 14, ...over,
});

describe("rate", () => {
  it("scores a solid mid game between 55 and 85", () => {
    const me = p({});
    const s = rate(me, [me, p({ puuid: "b", kills: 4 })], 28, true).score;
    expect(s).toBeGreaterThan(55);
    expect(s).toBeLessThan(85);
  });
  it("does not judge a support on farm", () => {
    const sup = p({ teamPosition: "UTILITY", totalMinionsKilled: 20, neutralMinionsKilled: 0, visionScore: 80, kills: 1, assists: 18, deaths: 2, totalDamageDealtToChampions: 6000 });
    const mates = [sup, p({ puuid: "b", totalDamageDealtToChampions: 60000, kills: 12 })];
    expect(rate(sup, mates, 30, true).score).toBeGreaterThan(55);
  });
  it("punishes feeding", () => {
    const feeder = p({ kills: 2, deaths: 14, assists: 2, totalMinionsKilled: 120, visionScore: 10, totalDamageDealtToChampions: 8000 });
    expect(rate(feeder, [feeder, p({ puuid: "b", kills: 20 })], 28, true).score).toBeLessThan(45);
  });
  it("leaves out farm and vision without lanes", () => {
    expect(Object.keys(rate(p({}), [p({})], 15, false).axes).sort()).toEqual(["fights", "impact"]);
  });
});

describe("rateGame", () => {
  it("finds an MVP on the winning side and an ACE on the losing one", () => {
    const m: RawMatch = {
      metadata: { matchId: "EUW1_1" },
      info: {
        gameCreation: 0, gameDuration: 1800, queueId: 420, gameVersion: "16.23",
        participants: [
          p({ puuid: "w1", kills: 10, deaths: 1, assists: 8 }),
          p({ puuid: "w2", kills: 1, deaths: 6, assists: 2 }),
          p({ puuid: "l1", teamId: 200, win: false, kills: 9, deaths: 5, assists: 3 }),
          p({ puuid: "l2", teamId: 200, win: false, kills: 0, deaths: 9, assists: 1 }),
        ],
      },
    };
    expect(mvpAndAce(rateGame(m))).toEqual({ mvp: "w1", ace: "l1" });
  });
});
