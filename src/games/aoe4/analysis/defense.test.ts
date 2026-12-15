import { describe, expect, it } from "vitest";
import type { GameSummary } from "@/games/aoe4/aoe4world/types";
import long from "./__fixtures__/game-263552145-summary.json";
import threeV3 from "./__fixtures__/game-263845103-summary.json";
import { defenseKind, defenseReadings, defenses } from "./defense";
import { expectedVillagers, townCenterSummary, villagerTimeline } from "./villagers";
import { townCenterIdle } from "./missed";
import { matchupReport } from "./matchup";
import { unitChoiceReadings } from "./choices";
import type { Phase } from "./compositions";

const b = long as unknown as GameSummary;
const c = threeV3 as unknown as GameSummary;
const player = (s: GameSummary, name: string) => s.players.find((p) => p.name === name)!;

describe("town centers", () => {
  it("counts the capital from the start and every town center built or lost", () => {
    expect(townCenterSummary(player(c, "Drumz"))).toEqual({ max: 3, secondAt: 583 });
    // A capital dated a few seconds in still counts from the start.
    expect(townCenterSummary(player(c, "Algea")).secondAt).toBe(1405);
    expect(townCenterSummary(player(c, "Ad1qee aoe4analyzer.app")).max).toBe(1);
  });

  it("expects one villager per 20 s per town center standing", () => {
    const p = player(c, "Papitiery"); // second town center at 9:06
    expect(expectedVillagers(p, 546)).toBeCloseTo(546 / 20);
    expect(expectedVillagers(p, 646)).toBeCloseTo(546 / 20 + 200 / 20);
  });

  it("measures the shortfall and idle time against every town center", () => {
    // French: town centers 15-25 % faster, so the two stops (11:47 and 22:09) cost about 8 villagers
    // (counted at 20 s each, this used to read as none missing).
    const one = villagerTimeline(player(c, "Ad1qee aoe4analyzer.app"), c.duration);
    expect(one.stops).toHaveLength(2);
    expect(one.missing).toBeGreaterThanOrEqual(5);
    expect(one.missing).toBeLessThanOrEqual(9);
    const idle = townCenterIdle(player(c, "Drumz"), c.duration)!;
    // Within the first 20 minutes: built 9:43, lost 11:48, rebuilt 15:34, so two at once at most.
    expect(idle.townCenters).toBe(2);
    expect(idle.idle).toBeGreaterThan(0);
  });
});

describe("defenses", () => {
  it("sorts walls, towers and keeps", () => {
    expect(defenseKind("palisade_wall")).toBe("palisade");
    expect(defenseKind("stone_gate")).toBe("stone");
    expect(defenseKind("outpost")).toBe("tower");
    expect(defenseKind("tower_house")).toBe("tower");
    expect(defenseKind("keep")).toBe("keep");
    expect(defenseKind("house")).toBeNull();
  });

  it("counts each player's pieces with their times", () => {
    const papi = defenses(c).find((d) => d.name === "Papitiery")!;
    // Three keeps and the great wall fortress.
    expect(papi.built.keep).toEqual([1441, 1534, 2296, 2549]);
    expect(papi.built.palisade.length).toBeGreaterThan(100);
    expect(papi.built.tower.every((t, i, a) => i === 0 || a[i - 1] <= t)).toBe(true);
  });

  it("reads the opponents' walls and the defense against raids", () => {
    const me = Number(player(b, "Papitiery").profileId);
    const fights = matchupReport(b, me)!.fights;
    const titles = defenseReadings(b, me, fights).map((r) => r.title);
    expect(titles).toContain("Ils se sont murés");
  });
});

describe("reaction to every raid", () => {
  it("follows each raid suffered, not only the first", () => {
    const me = Number(player(c, "Drumz").profileId);
    const r = matchupReport(c, me)!;
    const raids = r.fights.filter((f) => f.kind === "raided").length;
    expect(raids).toBeGreaterThan(1);
    expect(r.readings.map((x) => x.title)).toContainEqual(expect.stringMatching(new RegExp(`^Réaction aux raids : \\d+ sur ${raids}$`)));
  });
});

describe("unit choices", () => {
  const phase = (score: number): Phase => ({
    age: 3,
    label: "Âge des châteaux",
    from: 600,
    to: 900,
    sides: [
      {
        team: 0,
        enemy: [{ key: "archer", label: "Archer", count: 30 }],
        players: [
          {
            name: "Moi",
            civilization: "english",
            produced: [{ key: "knight", label: "Chevalier", count: 20, score }],
            score,
            best: [{ key: "horseman", label: "Cavalier", score: 2.5 }],
            ideal: [],
            winning: null,
          },
        ],
      },
    ],
  });

  it("praises units that win their trades", () => {
    expect(unitChoiceReadings([phase(1.8)], "Moi")[0]).toMatchObject({ tone: "good", title: "Bons choix d'unités" });
  });

  it("flags units that lose their trades and names better ones", () => {
    const [r] = unitChoiceReadings([phase(0.4)], "Moi");
    expect(r.tone).toBe("bad");
    expect(r.detail).toContain("Cavalier");
  });

  it("says nothing for an even trade", () => {
    expect(unitChoiceReadings([phase(1)], "Moi")).toEqual([]);
  });
});
