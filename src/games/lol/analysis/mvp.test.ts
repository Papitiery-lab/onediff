import { describe, expect, it } from "vitest";
import { impactPoints, mvpAndAceByImpact } from "./mvp";
import type { RawParticipant } from "../riot/match";

const p = (o: Partial<RawParticipant>) => ({ puuid: "x", teamId: 100, win: true, kills: 0, deaths: 0, assists: 0, totalDamageDealtToChampions: 10000, ...o }) as RawParticipant;

describe("mvp by impact", () => {
  it("can pick someone other than the best score: a support who sets up the fights", () => {
    const players = [
      p({ puuid: "adc", kills: 6, deaths: 4, assists: 4, totalDamageDealtToChampions: 30000 }),
      p({ puuid: "sup", kills: 1, deaths: 1, assists: 22, totalHealsOnTeammates: 9000, timeCCingOthers: 60, totalDamageDealtToChampions: 8000 }),
      p({ puuid: "l1", win: false, teamId: 200, kills: 3, assists: 3, deaths: 8 }),
    ];
    expect(mvpAndAceByImpact(players)).toEqual({ mvp: "sup", ace: "l1" });
  });
  it("dying costs points and a Baron brings them", () => {
    const base = p({ kills: 2 });
    expect(impactPoints(p({ kills: 2, deaths: 5 }), [base])).toBeLessThan(impactPoints(base, [base]));
    expect(impactPoints(p({ kills: 2, baronKills: 1 }), [base])).toBeGreaterThan(impactPoints(base, [base]));
  });
});
