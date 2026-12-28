import { describe, expect, it } from "vitest";
import { decode, settle, sureBuffs, verdict, extras, glyphs, barredBy, firmOf } from "../../../scripts/dofus-spell-decode.mjs";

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
  it("reads the Bellaura at its base size, and never the damage of a later moment", () => {
    const zone = (param1: number, shape = 67) => ({ zoneDescr: { shape, param1, param2: 0 } });
    const inside = "A,ICH{11,12,13,14,15,16},F50000";
    const read = (l: object[]) => decode(l, () => true, false, true);
    expect(read([line({ targetMask: inside, ...zone(2) }), { actionId: 2160, diceNum: 1 }])).toMatchObject({ hits: [["d", "a", 20, 24, 67, 2, 0]], other: false });
    expect(decode([line({ targetMask: inside, ...zone(2) })]).hits).toEqual([]);
    expect(read([1, 2, 3].map((n) => line({ targetMask: "A,F50000", diceNum: 10 * n, diceSide: 10 * n, ...zone(n) }))).hits).toEqual([["d", "a", 20, 20, 67, 2, 0]]);
    expect(read(["=1", "=2", ">2"].map((n, i) => line({ targetMask: `A,*Ct33276${n}`, ...zone(i + 1, 85) }))).hits).toEqual([["d", "a", 20, 24, 85, 2, 0]]);
    expect(read([line({ targetMask: inside, ...zone(2) }), line({ diceNum: 25, diceSide: 0 })])).toMatchObject({ hits: [["d", "a", 20, 24, 67, 2, 0]], other: true });
    expect(settle([decode([line({})])], "Soigne les alliés. • Occasionne des dommages Air aux ennemis qui entrent dans sa Bellaura.")[0].hits).toEqual([]);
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

describe("effects other than damage", () => {
  const line = (effectId: number, o: Record<string, unknown> = {}) => ({ effectId, diceNum: 10, diceSide: 0, value: 0, duration: 1, targetMask: "A", triggers: "I", zoneDescr: { shape: 80, param1: 1, param2: 0 }, ...o });
  // [kind, min, max, turns, wait, moment, whom, shape, p1, p2]
  it("reads heals with their element, and whom they reach", () => {
    expect(extras([line(108, { diceNum: 30, diceSide: 34, duration: 0, targetMask: "a", zoneDescr: { shape: 67, param1: 2, param2: 0 } })])).toEqual([["h.f", 30, 34, 0, 0, 0, 14, 67, 2, 0]]);
    expect(extras([line(1109, { targetMask: "C", duration: 0 })])).toEqual([["hp", 10, 10, 0, 0, 0, 1, 80, 1, 0]]);
  });
  it("tells the AP that can be dodged from those that cannot", () => {
    expect(extras([line(1079, { diceNum: 2 }), line(168, { diceNum: 3 })]).map((r: unknown[]) => [r[0], r[1]])).toEqual([["ap", 2], ["ap!", 3]]);
  });
  it("gives the caster what a steal takes", () => {
    expect(extras([line(266, { diceNum: 100, duration: 3, targetMask: "a,A" })]).map((r: unknown[]) => [r[0], r[1], r[3], r[6]])).toEqual([["cha", -100, 3, 62], ["cha", 100, 3, 1]]);
  });
  it("counts the turns of what works on each hit, or at each turn", () => {
    expect(extras([line(1163, { diceNum: 70, duration: 0, effectTriggerDuration: 2, targetMask: "a", triggers: "D" })])).toEqual([["taken", -30, -30, 2, 0, 0, 14, 80, 1, 0]]);
    expect(extras([line(108, { diceNum: 29, diceSide: 32, duration: 0, effectTriggerDuration: 3, targetMask: "a", triggers: "TB" })])[0].slice(0, 7)).toEqual(["h.f", 29, 32, 3, 0, 1, 14]);
  });
  it("leaves out what depends on a state, a summon or chance", () => {
    expect(extras([line(1079, { targetMask: "A,*E498" }), line(1020, { targetMask: "a,P,F3112" }), line(108, { targetMask: "a", random: 16 }), line(1109, { targetMask: "a", triggers: "CPT" })])).toEqual([]);
  });
  it("reads a glyph: when it works, for how long, what it does", () => {
    const g = glyphs([line(401, { diceNum: 7, diceSide: 3, duration: 2, value: 158, zoneDescr: { shape: 67, param1: 3, param2: 0 } })], () => [{ grade: 3, effects: [line(96, { diceNum: 28, diceSide: 32, duration: 0, zoneDescr: { shape: 67, param1: 3, param2: 0 } }), line(950)] }]);
    expect(g).toEqual([["start", 2, 67, 3, 0, [["d", "w", 28, 32, 67, 3, 0]], []]]);
  });
  it("reads the states that change a fight, with who they are for", () => {
    const state = (id: number, o: object = {}) => line(950, { diceNum: 0, diceSide: 0, value: id, duration: 1, targetMask: "a,A", ...o });
    const kinds = (l: object[]) => (extras(l) as [string][]).map((r) => r[0]);
    expect([7, 6, 97, 157, 218, 76, 42, 96].map((id) => kinds([state(id)])[0])).toEqual(["grounded", "rooted", "fixed", "steady", "peaceful", "unhealable", "disarmed", "free"]);
    // A state that only one class uses is left out.
    expect(kinds([state(999999)])).toEqual([]);
    expect(barredBy("HS!7&HS!6")).toEqual(["grounded", "rooted"]);
    expect(firmOf([{ ...state(7), dispellable: 3 }, { ...state(76), dispellable: 1 }])).toEqual(["grounded"]);
  });
});
