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
