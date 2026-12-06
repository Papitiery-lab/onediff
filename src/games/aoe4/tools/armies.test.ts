import { describe, expect, it } from "vitest";
import { teamArmies, type Age, type ArmyData, type UnitRole } from "./armies";
import { CIV_ARMY } from "./teams";
import fixture from "./armies.fixture.json";
import proData from "./data/pro-armies.json";

// Rosters of a few civs: roleOf() of the data.aoe4world units, saved on 2026-12-06 (Imperial reuses Castle).
const rosters = fixture as Record<string, Record<string, string>>;
const roster = (civ: string, age: Age) =>
  new Map(
    Object.entries(rosters[`${civ}:${Math.min(age, 3)}`] ?? {}).map(([id, roles]) => {
      const set = new Set(roles.split(","));
      const r = Object.fromEntries(["cav", "ranged", "infantry", "heavy", "antiCav", "antiArmor", "antiRanged", "antiLight"].map((k) => [k, set.has(k)]));
      return [id, r as UnitRole];
    }),
  );
const data: ArmyData = { roster, pro: (proData as unknown as { civs: ArmyData["pro"] }).civs };
const ids = (a: { units: { id: string }[] }) => a.units.map((u) => u.id);
const ANTI_CAV = /spearman|pikeman/;

describe("armies", () => {
  it("keeps the civ's backbone from top players without an enemy", () => {
    const { ours } = teamArmies(["english"], [], data, CIV_ARMY);
    expect(ours[0][0].units[0]).toMatchObject({ id: "longbowman", why: "core" });
  });

  it("brings spearmen or pikemen to every player against a cavalry civ", () => {
    const { ours } = teamArmies(["chinese", "jin_dynasty", "scots"], ["english", "french", "ottomans"], data, CIV_ARMY);
    for (const player of ours) for (const age of player) expect(ids(age).some((id) => ANTI_CAV.test(id)), ids(age).join()).toBe(true);
    // Scots use their pikemen, with the reason.
    const pike = ours[2][0].units.find((u) => u.id === "pikeman")!;
    expect(pike.why).toBe("antiCav");
    expect(pike.against).toContainEqual({ civ: "french", id: "royal_knight" });
  });

  it("keeps a melee line and shots in every army", () => {
    const cases: [string[], string[]][] = [
      [["chinese", "jin_dynasty", "scots"], ["english", "french", "ottomans"]],
      [["english"], ["french"]],
      [["french"], ["english"]],
      [["holy_roman_empire"], ["mongols"]],
      [["mongols"], ["holy_roman_empire"]],
      [["vikings"], ["chinese"]],
    ];
    for (const [ours, theirs] of cases) {
      const built = teamArmies(ours, theirs, data, CIV_ARMY);
      built.ours.forEach((player, i) =>
        player.forEach((a) => {
          const r = roster(ours[i], a.age);
          const label = `${ours[i]} ${a.age}: ${ids(a).join()}`;
          expect(ids(a).some((id) => !r.get(id)!.ranged), label).toBe(true);
          expect(ids(a).some((id) => r.get(id)!.ranged), label).toBe(true);
        }),
      );
    }
  });

  it("splits the other answers between allies, as team duties", () => {
    const { ours } = teamArmies(["chinese", "jin_dynasty", "scots"], ["english", "french", "ottomans"], data, CIV_ARMY);
    const castle = ours.map((p) => p[1].units.filter((u) => u.duty).map((u) => u.why));
    const all = castle.flat();
    expect(all).toContain("antiRanged");
    expect(all).toContain("antiArmor");
    // Not everything on one player.
    expect(castle.filter((d) => d.length > 0).length).toBeGreaterThan(1);
  });

  it("answers longbows with knights for the French and knights with spearmen for the English", () => {
    const fr = teamArmies(["french"], ["english"], data, CIV_ARMY).ours[0][0];
    expect(fr.units[0]).toMatchObject({ id: "royal_knight", why: "antiRanged" });
    const en = teamArmies(["english"], ["french"], data, CIV_ARMY).ours[0][0];
    expect(ids(en)).toContain("spearman");
  });
});
