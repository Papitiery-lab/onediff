import { describe, expect, it } from "vitest";
import { briefing, type BriefLine } from "./briefing";
import { EMPTY_SAMPLE, teamModel, teamPlan } from "./teams";
import { type Age, type ArmyData, type UnitRole } from "./armies";
import fixture from "./armies.fixture.json";
import proData from "./data/pro-armies.json";

const rosters = fixture as Record<string, Record<string, string>>;
const roster = (civ: string, age: Age) =>
  new Map(
    Object.entries(rosters[`${civ}:${Math.min(age, 3)}`] ?? {}).map(([id, roles]) => {
      const set = new Set(roles.split(","));
      return [id, Object.fromEntries(["cav", "ranged", "infantry", "heavy", "antiCav", "antiArmor", "antiRanged", "antiLight"].map((k) => [k, set.has(k)])) as UnitRole];
    }),
  );
const data: ArmyData = { roster, pro: (proData as unknown as { civs: ArmyData["pro"] }).civs };
const model = teamModel(EMPTY_SAMPLE, {});
const marshland = { sacredSites: "3", tradePosts: "2", features: ["stealth", "lake"], kind: "land", openness: "mixed", gold: { exposure: "exposed" } };
const ours = ["chinese", "jin_dynasty", "scots"];
const theirs = ["english", "french", "ottomans"];
const plan = teamPlan(model, ours, theirs, data, { favours: ["boom"], hinders: [] });
const b = briefing(plan.players, plan.enemies, marshland);
const keys = (lines: BriefLine[]) => lines.map((l) => l.key);

describe("briefing", () => {
  it("tells each player what to do in Feudal, Castle and Imperial, and the army together", () => {
    expect(b.ages.map((a) => a.age)).toEqual([2, 3, 4]);
    for (const a of b.ages) {
      expect(a.cells.map((c) => c.civ)).toEqual(ours);
      expect(a.cells.every((c) => c.units.length > 0)).toBe(true);
      expect(keys(a.together)).toContain("together.front");
      expect(keys(a.together)).toContain("together.ranged");
    }
    // One player brings the siege in Imperial.
    expect(b.ages[2].cells.filter((c) => c.line.key === "imperialSiege")).toHaveLength(1);
  });

  it("says when they hit and what each of us has ready, by name", () => {
    expect(b.threats[0]).toMatchObject({ key: "earlyHit" });
    const ready = b.threats.filter((l) => l.key === "earlyHold" || l.key === "earlyMeet");
    expect(ready.map((l) => l.values.civ)).toEqual(ours);
  });

  it("answers each enemy's Castle army with a named player and unit", () => {
    const french = b.threats.find((l) => l.key === "castleArmy" && (l.values.civs as { civs: string[] }).civs.includes("french"))!;
    expect(french.values.answers).toEqual({ answers: expect.arrayContaining([{ civ: "scots", unit: { civ: "scots", id: "pikeman" } }]) });
  });

  it("ties every threat line to the enemy civs it is about, to group them per enemy", () => {
    expect(b.threats.every((l) => (l.against?.length ?? 0) > 0)).toBe(true);
    const french = b.threats.filter((l) => l.against?.includes("french"));
    expect(french.some((l) => l.key === "castleArmy")).toBe(true);
  });

  it("gives every map action to a player", () => {
    expect(b.actions.length).toBeGreaterThan(2);
    for (const l of b.actions) expect(ours).toContain(l.values.civ);
    // The boomer is busy booming: someone else takes the sacred sites.
    const sacred = b.actions.find((l) => l.key === "sacred")!;
    expect(plan.players.find((p) => p.civ === sacred.values.civ)!.role).not.toBe("boom");
  });

  it("works in 1v1 and without an enemy", () => {
    const solo = teamPlan(model, ["english"], ["french"], data);
    expect(briefing(solo.players, solo.enemies, null).threats.length).toBeGreaterThan(0);
    const alone = teamPlan(model, ["english"], [], data);
    const none = briefing(alone.players, alone.enemies, null);
    expect(none.threats).toEqual([]);
    expect(none.ages[0].cells).toHaveLength(1);
  });
});
