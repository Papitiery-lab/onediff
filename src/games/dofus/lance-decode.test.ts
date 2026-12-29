import { describe, expect, it } from "vitest";
import { lanced, lanceOf } from "../../../scripts/dofus-spell-decode.mjs";
import { damageOf } from "./spell-damage";

const line = (effectId: number, targetMask: string, more: object = {}) => ({ effectId, diceNum: 1, diceSide: 0, value: 0, targetMask, triggers: "I", duration: 0, delay: 0, random: 0, zoneDescr: { shape: 80, param1: 1, param2: 0 }, ...more });

describe("the Lance of the Forgelance, read in the game data", () => {
  it("tells who can cast from the state the game asks for", () => {
    expect(lanceOf("Elding", [], "HS=3360|HS=3589")?.use).toBe("hand");
    expect(lanceOf("Muspel", [], "HS=3361&HS!3735")).toMatchObject({ use: "ground", ban: true });
    expect(lanceOf("Effondrement", [line(1160, "a,P,F7139,*E3361,*e3589", { diceNum: 30711 })], "HS!3735")?.use).toBe("either");
    expect(lanceOf("Pression", [line(97, "A")], null)).toBeNull();
  });
  it("tells which spells call the Lance back: always, or only when aimed at it", () => {
    const all = line(792, "a,P,F7139,*E3361", { diceNum: 30712, zoneDescr: { shape: 97, param1: 1, param2: 0 } });
    const one = line(792, "a,P,F7139", { diceNum: 30712 });
    expect(lanceOf("Fente", [all], "HS!3735")?.back).toBe("always");
    expect(lanceOf("Galanterie", [one], null)?.back).toBe("aimed");
  });
  it("keeps the lines of the tooltip, and leaves out their copies", () => {
    const l = lanced([line(98, "A,F50000", { diceNum: 23 }), line(98, "A", { diceNum: 26 }), line(2960, "a,A,*E3360"), line(138, "a,*E3360", { diceNum: 200 })]);
    expect(l.map((e: { effectId: number; targetMask: string; diceNum: number }) => [e.effectId, e.targetMask, e.diceNum])).toEqual([[98, "A", 23], [138, "a", 200]]);
  });
  it("gives every spell of the class its numbers", () => {
    const of = (id: number) => { const d = damageOf(id)!; return { hits: d.ranks.at(-1)!.hits.map((h) => [h.min, h.max]), x: d.extras.map((e) => [e.kind, e.min, e.turns, e.to]) }; };
    expect(of(23841).x).toEqual([["shorten", 1, 0, 48]]);
    expect(damageOf(23841)!.ranks.at(-1)!.buffs).toMatchObject([{ stat: "power", min: 200, duration: 2 }]);
    expect(of(23842).x).toEqual([["erosion", 20, 2, 48], ["range", -3, 2, 48]]);
    expect(damageOf(23826)!.ranks.at(-1)!.buffs).toMatchObject([{ stat: "mp", min: 2, duration: 1 }]);
    expect(of(23735)).toEqual({ hits: [[23, 26]], x: [["noa", 1, 2, 48]] });
    expect(of(23755).hits).toEqual([[24, 28], [24, 28]]);
    expect(damageOf(23750)!.perHead).toMatchObject({ n: 12, zone: { p1: 3 }, all: false, most: 4 });
    expect(of(23738).x).toEqual([["power", 50, 2, 1]]);
    expect(of(23386).x).toEqual([["fixed", 1, 1, 1], ["meleeRes", 75, 1, 1], ["parade", 1, 1, 1]]);
    expect(of(23846).x).toEqual([["fixed", 1, 1, 1], ["rangedRes", 35, 1, 1]]);
    expect(of(23838).x).toEqual([["armor", 9, 1, 14], ["embrace", 10, 1, 14]]);
    expect(of(23723).x).toEqual([["armor", 2, 1, 1]]);
    expect(of(23823).x).toEqual([["finalDmg", -10, 1, 48]]);
    expect(damageOf(23268)!.lance).toMatchObject({ use: "home", back: "always", line: { min: 30, max: 34 }, around: { min: 26, max: 30 } });
    expect(damageOf(23386)!.lance).toMatchObject({ riposte: { hit: { el: "b", min: 26, max: 30 }, push: 3 } });
    expect(damageOf(23735)!.lance).toMatchObject({ burst: { el: "a", min: 28, max: 31 }, blind: true });
    expect(damageOf(23846)!.lance).toMatchObject({ circle: { hit: { min: 34, max: 38 }, pull: 2, zone: { p1: 2 } } });
  });
});
