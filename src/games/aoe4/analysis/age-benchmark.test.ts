import { describe, expect, it } from "vitest";
import summary from "./__fixtures__/game-263845103-summary.json";
import type { GameSummary } from "@/games/aoe4/aoe4world/types";
import {
  ageupKind,
  compareAges,
  feudalLandmark,
  matchupReadings,
  rankGroup,
  referenceRow,
  timingReading,
  type AgeupStats,
  type TimingBucket,
} from "./age-benchmark";

const game = summary as unknown as GameSummary;

describe("rankGroup", () => {
  it("follows aoe4world's rating ranges", () => {
    expect(rankGroup(null)).toBeNull();
    expect(rankGroup(450)).toBe("bronze");
    expect(rankGroup(699)).toBe("silver");
    expect(rankGroup(700)).toBe("gold");
    expect(rankGroup(999)).toBe("gold");
    expect(rankGroup(1250)).toBe("diamond");
    expect(rankGroup(1700)).toBe("conqueror");
  });
});

describe("ageupKind", () => {
  it("matches the game's mode, so a 3v3 is not compared to 1v1 players", () => {
    expect(ageupKind("rm_solo")).toBe("rm_solo");
    expect(ageupKind("rm_1v1")).toBe("rm_solo");
    expect(ageupKind("rm_3v3")).toBe("rm_3v3");
    expect(ageupKind("qm_2v2")).toBe("rm_2v2");
    expect(ageupKind("rm_team", 4)).toBe("rm_4v4");
    expect(ageupKind(undefined)).toBe("rm_solo");
  });
});

describe("compareAges", () => {
  const ref = { civ: "english", games: 5000, winRate: 50, feudal: 300.6, castle: 866.5, imperial: null };
  it("compares each age both reached, negative when earlier", () => {
    expect(compareAges({ feudalAt: 290, castleAt: 900, imperialAt: 1500 }, ref)).toEqual([
      { age: "feudal", mine: 290, average: 301, diff: -11 },
      { age: "castle", mine: 900, average: 867, diff: 34 },
    ]);
  });
  it("says nothing on a thin sample or a missing civ", () => {
    expect(compareAges({ feudalAt: 290, castleAt: null, imperialAt: null }, { ...ref, games: 50 })).toEqual([]);
    expect(compareAges({ feudalAt: 290, castleAt: null, imperialAt: null }, undefined)).toEqual([]);
  });
});

const landmarks = [
  { pbgid: 9004064, name: "Flower Pagoda", civs: ["jin_dynasty"], newAge: 2 },
  { pbgid: 9004063, name: "Great Pasture", civs: ["jin_dynasty"], newAge: 2 },
  { pbgid: 9004065, name: "Mountain Hall", civs: ["jin_dynasty"], newAge: 3 },
  { pbgid: 145539, name: "Imperial Academy", civs: ["chinese"], newAge: 2 },
  { pbgid: 145547, name: "Barbican of the Sun", civs: ["chinese"], newAge: 2 },
];

describe("feudalLandmark", () => {
  it("finds the landmark the player aged up with, the first one when there are two", () => {
    const papi = game.players.find((p) => p.name === "Papitiery")!;
    const drumz = game.players.find((p) => p.name === "Drumz")!;
    expect(feudalLandmark(papi, landmarks)?.name).toBe("Flower Pagoda");
    expect(feudalLandmark(drumz, landmarks)?.name).toBe("Imperial Academy");
  });
});

describe("referenceRow", () => {
  const row = (games: number, landmark: number | null = null) => ({ civ: "jin_dynasty", games, winRate: 50, feudal: 280, castle: 800, imperial: null, landmark });
  const stats = (n: number): AgeupStats => ({ civs: [row(5000)], byLandmark: [row(n, 9004064)], landmarks });
  it("prefers players who took the same landmark, when there are enough of them", () => {
    expect(referenceRow(stats(800), "jin_dynasty", landmarks[0])?.landmark).toBe(9004064);
    expect(referenceRow(stats(40), "jin_dynasty", landmarks[0])?.landmark).toBeNull();
    expect(referenceRow(stats(800), "jin_dynasty", null)?.games).toBe(5000);
  });
});

describe("timingReading", () => {
  // Win rate drops by 4 points every 30 s from 4:00 (60 %) to 6:00 (44 %).
  const buckets: TimingBucket[] = [];
  for (let at = 240; at < 390; at += 5) {
    const band = Math.floor((at - 240) / 30);
    buckets.push({ age: "age2", at, wins: 6 * (60 - band * 4), losses: 6 * (40 + band * 4) });
  }
  it("gives the win rate of the player's band and of the best band", () => {
    const r = timingReading(buckets, "feudal", 335)!;
    expect(r.best).toMatchObject({ from: 240, to: 270, winRate: 60 });
    expect(r.band).toMatchObject({ from: 330, to: 360 });
    expect(Math.round(r.band!.winRate)).toBe(48);
    expect(r.overall).toBe(52);
  });
  it("says nothing when the player did not reach the age or the data is thin", () => {
    expect(timingReading(buckets, "feudal", null)).toBeNull();
    expect(timingReading(buckets.slice(0, 6), "feudal", 250)).toBeNull();
  });
});

describe("matchupReadings", () => {
  it("keeps each opposing civ once, with enough games", () => {
    const rows = [
      { opponent: "scots", games: 900, winRate: 52.4 },
      { opponent: "english", games: 40, winRate: 70 },
    ];
    expect(matchupReadings(rows, ["scots", "english", "scots", "french"])).toEqual([{ opponent: "scots", games: 900, winRate: 52 }]);
  });
});
