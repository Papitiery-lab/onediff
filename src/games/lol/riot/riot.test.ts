import { describe, expect, it } from "vitest";
import { parseRiotId, riotIdSlug } from "./regions";
import { summarize, toMatchLine, type RawMatch, type RawParticipant } from "./match";

const player = (over: Partial<RawParticipant>): RawParticipant => ({
  puuid: "x",
  championId: 950,
  championName: "Naafiri",
  champLevel: 15,
  teamId: 100,
  teamPosition: "JUNGLE",
  win: true,
  kills: 0,
  deaths: 0,
  assists: 0,
  totalMinionsKilled: 0,
  neutralMinionsKilled: 0,
  goldEarned: 0,
  totalDamageDealtToChampions: 0,
  visionScore: 0,
  item0: 0,
  item1: 0,
  item2: 0,
  item3: 0,
  item4: 0,
  item5: 0,
  item6: 3364,
  summoner1Id: 11,
  summoner2Id: 4,
  ...over,
});

const game = (participants: RawParticipant[], seconds = 1800): RawMatch => ({
  metadata: { matchId: "EUW1_1" },
  info: { gameCreation: 0, gameDuration: seconds, queueId: 420, gameVersion: "16.23.1", participants },
});

describe("Riot ID", () => {
  it("lit Pseudo#TAG et la forme d'URL Pseudo-TAG", () => {
    expect(parseRiotId("Papi Tiery#EUW")).toEqual({ gameName: "Papi Tiery", tagLine: "EUW" });
    expect(parseRiotId("Papi-Tiery-EUW")).toEqual({ gameName: "Papi-Tiery", tagLine: "EUW" });
    expect(parseRiotId("Papitiery")).toBeNull();
    expect(parseRiotId("Papitiery#")).toBeNull();
    expect(decodeURIComponent(riotIdSlug("Papi Tiery", "EUW"))).toBe("Papi Tiery-EUW");
  });
});

describe("ligne de partie", () => {
  const me = player({ puuid: "me", kills: 8, deaths: 2, assists: 6, totalMinionsKilled: 30, neutralMinionsKilled: 150 });
  const mate = player({ puuid: "m", kills: 12, championName: "Ahri" });
  const enemy = player({ puuid: "e", teamId: 200, win: false, championName: "Skarner" });

  it("calcule KDA, CS par minute et participation aux éliminations", () => {
    const l = toMatchLine(game([me, mate, enemy]), "me")!;
    expect(l.kda).toBe(7);
    expect(l.cs).toBe(180);
    expect(l.csPerMin).toBe(6);
    expect(l.killShare).toBeCloseTo(14 / 20);
    expect(l.position).toBe("Jungle");
    expect(l.queue).toBe("Solo/duo");
    expect(l.team.map((t) => t.champion)).toEqual(["Naafiri", "Ahri"]);
    expect(l.enemies.map((t) => t.champion)).toEqual(["Skarner"]);
  });

  it("ignore les remakes dans le bilan", () => {
    const won = toMatchLine(game([me, enemy]), "me")!;
    const remake = toMatchLine(game([{ ...me, win: false }, enemy], 200), "me")!;
    expect(remake.remake).toBe(true);
    const s = summarize([won, remake]);
    expect(s.games).toBe(1);
    expect(s.wins).toBe(1);
    expect(s.champions).toEqual([{ champion: "Naafiri", games: 1, wins: 1 }]);
  });

  it("renvoie null si le joueur n'est pas dans la partie", () => {
    expect(toMatchLine(game([enemy]), "me")).toBeNull();
  });
});
