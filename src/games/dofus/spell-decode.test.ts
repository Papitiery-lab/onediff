import { describe, expect, it } from "vitest";
import { decode, settle, sureBuffs, verdict } from "../../../scripts/dofus-spell-decode.mjs";

const line = (o: object) => ({ actionId: 98, diceNum: 20, diceSide: 24, triggers: "I", targetMask: "a,A", random: 0, delay: 0, duration: 0, zoneDescr: { shape: 80, param1: 1, param2: 0 }, ...o });
const read = (l: object[], text = "Occasionne des dommages Air, Feu.") => verdict([{ ...decode(l), c: decode([]) }], text);

describe("spell decoder", () => {
  it("reads a plain hit", () => {
    expect(decode([line({})]).hits).toEqual([["d", "a", 20, 24, 80, 1, 0]]);
    expect(read([line({})])).toBe("ok");
  });
  it("never sums random alternatives", () => {
    const d = decode([line({ random: 50 }), line({ random: 50, actionId: 99 })]);
    expect(d.hits).toEqual([]);
    expect(d.random).toHaveLength(2);
  });
  it("reads the weapon mastery: power for the weapon alone", () => {
    expect(decode([line({ actionId: 1144, diceNum: 300, diceSide: 0, targetMask: "C", duration: 3 })]).buffs).toEqual([["weaponPower", 300, 300, 3, 0, 0, 0]]);
    expect(sureBuffs([["weaponPower", 300, 300, 3]], "Augmente la Puissance de l'arme du lanceur.")).toHaveLength(1);
  });
  it("reads a hit and a bonus drawn together, and says the bonus cannot be stated", () => {
    const pair = (group: number, hit: number, stat: number) => [line({ random: 25, group, actionId: hit }), line({ random: 25, group, actionId: stat, diceNum: 160, diceSide: 0, targetMask: "C" })];
    const d = decode([...pair(1, 98, 119), ...pair(2, 99, 126)]);
    expect(d.random).toHaveLength(2);
    expect(d).toMatchObject({ other: false, buffs: [], drawn: true });
    // Half of the chances give something else: not the whole spell.
    expect(decode([line({ random: 50, group: 1 })])).toMatchObject({ random: [], other: true });
  });
  it("leaves out damage tied to a state, delayed or triggered, and says so", () => {
    for (const o of [{ targetMask: "A,*E498" }, { targetMask: "A,e12" }, { delay: 2 }, { triggers: "TB" }]) {
      expect(decode([line({}), line(o)])).toMatchObject({ hits: [expect.anything()], other: true });
      expect(read([line(o)])).toBe("x");
    }
  });
  it("does not add a centre hit to a ring hit", () => expect(decode([line({}), line({ zoneDescr: { shape: 67, param1: 2, param2: 1 } })])).toMatchObject({ hits: [], other: true }));
  it("ignores damage dealt to the caster's own side", () => expect(decode([line({ targetMask: "C" })])).toMatchObject({ hits: [], other: false }));
  it("rejects an element the spell's text does not name", () => expect(read([line({})], "Occasionne des dommages Terre.")).toBe("x"));
  it("does not call a summon's damage 'no damage'", () => expect(read([], "Invoque un Tofu qui peut occasionner des dommages Air.")).toBe("x"));
  it("keeps only the direct hit when the text says the rest comes from a state", () => {
    const r = settle([decode([line({}), line({ diceNum: 11, diceSide: 13 })])], "Occasionne des dommages Air et applique l'état X : • Occasionne des dommages Air si la cible perd des PA.");
    expect(r[0]).toMatchObject({ hits: [["d", "a", 20, 24, 80, 1, 0]], other: true });
    expect(settle([decode([line({})])], "Applique l'état X : • Vole de la vie si la cible subit un piège.")[0].hits).toEqual([]);
    expect(settle([decode([line({}), line({})])], "Occasionne des dommages Air en zone.")[0].hits).toHaveLength(2);
  });
  it("states a bonus only when nothing conditions it", () => {
    expect(sureBuffs([["power", 100, 100, 3]], "Augmente la Puissance du lanceur.")).toHaveLength(1);
    expect(sureBuffs([["mp", 1, 1, 2]], "Donne 1 PM au lanceur si la cible est la Proie.")).toBeNull();
  });
});
