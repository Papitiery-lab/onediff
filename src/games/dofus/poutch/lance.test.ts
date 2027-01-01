import { describe, expect, it } from "vitest";
import { think } from "./brain";
import type { Attacker } from "./damage";
import { castIn, endTurn, heroId, newDuel, passTurn, refusalIn, unitAt, unitOf, unitsOf, usable, walkIn, type Duel, type Hero } from "./duel";
import { gripIn, lanceIn } from "./duel-lance";
import { at, dist, key, type Cell } from "./grid";
import { NO_AID, type Sheet } from "./sheet";
import { partly, spellsOf } from "./spells";
import { steadyClock } from "./steady-clock";

steadyClock();

const five = (n: number) => ({ neutral: n, earth: n, fire: n, water: n, air: n });
const atk = (p: Partial<Attacker> = {}): Attacker => ({ chars: five(0), power: 0, damage: 0, elementDamage: five(0), critDamage: 0, spellPct: 0, weaponPct: 0, meleePct: 0, rangedPct: 0, pushDamage: 0, level: 200, ...p });
const sheet = (p: Partial<Sheet> = {}): Sheet => ({ ap: 12, mp: 6, range: 0, crit: 0, summons: 1, life: 4000, init: 100, atk: atk(), res: { pct: five(0), flat: five(0), push: 0, crit: 0, melee: 0, ranged: 0 }, aid: NO_AID, ...p });
const hero = (cls: number, p: Partial<Sheet> = {}): Hero => ({ cls: String(cls), sheet: sheet(p), spells: spellsOf(cls) });
const [FORGE, IOP] = [20, 8];
const A = at(3, 8);
const by = (dx: number, dy = 0): Cell => ({ x: A.x + dx, y: A.y + dy });
const fight = (to = by(1), foe = hero(IOP)): Duel => newDuel({ heroes: [hero(FORGE), foe], cells: [A, to], walls: new Set(), first: 0 });
/** Late enough for the spells that wait. */
const later = (d: Duel): Duel => ({ ...d, turn: 6 });
const spell = (d: Duel, name: string, seat = 0) => { const s = d.players[seat].hero.spells.find((x) => x.name[0] === name); if (!s) throw new Error(name); return s; };
/** Every spell can be cast again: a test only looks at one rule. */
const fresh = (d: Duel): Duel => ({ ...d, players: d.players.map((t) => ({ ...t, casts: [], spent: { ap: 0, mp: 0 } })) });
const why = (d: Duel, name: string, aim: Cell) => refusalIn(d, heroId(d.playing), spell(d, name, d.playing), aim);
const full = (d: Duel, name: string, aim: Cell) => { const no = why(d, name, aim); if (no) throw new Error(`${name}: ${no}`); return castIn(d, heroId(d.playing), spell(d, name, d.playing), aim, () => 0.5); };
const cast = (d: Duel, name: string, aim: Cell) => fresh(full(d, name, aim).duel);
const me = (d: Duel) => unitOf(d, 0)!;
const foe = (d: Duel) => unitOf(d, heroId(1))!;
/** The Lance on the ground at this cell. */
const laid = (d: Duel, c: Cell) => fresh(castIn(later(d), 0, spell(d, "Épilogue"), c, null).duel);
const lance = (d: Duel) => { const l = lanceIn(d, 0); return l ? key(l.at) : "hand"; };

describe("the place of the Lance", () => {
  it("is held at first, laid by a spell, and called back by another", () => {
    const d = fight(by(8));
    expect([lance(d), gripIn(d, me(d))]).toEqual(["hand", "hand"]);
    const down = cast(d, "Épilogue", by(3));
    expect([lance(down), gripIn(down, me(down))]).toEqual([key(by(3)), "ground"]);
    expect(lance(cast(down, "Épilogue", by(3)))).toBe("hand");
    expect(why(down, "Épilogue", by(2))).toBe("lanceAim");
  });
  it("is one creature only, wherever it is laid again", () => {
    const d = cast(laid(fight(by(8)), by(3)), "Oriflamme", by(0, 2));
    expect(unitsOf(d).filter((u) => u.mate)).toHaveLength(1);
    expect(lance(d)).toBe(key(by(0, 2)));
  });
  it("stops the spells of the hand once it is far", () => {
    const d = laid(fight(by(1)), by(3));
    expect(why(d, "Estoc Brûlant", by(1))).toBe("lanceHand");
    expect(why(later(fight(by(1))), "Muspel", by(1))).toBe("lanceGround");
    expect(why(d, "Muspel", by(1))).toBe("lanceAim");
    expect(why(d, "Muspel", by(3))).toBeNull();
  });
  it("is picked up on the way when it lies right beside its owner", () => {
    const d = laid(fight(by(1)), by(0, 1));
    expect(gripIn(d, me(d))).toBe("beside");
    expect(why(d, "Estoc Brûlant", by(1))).toBeNull();
    expect(lance(cast(d, "Estoc Brûlant", by(1)))).toBe("hand");
  });
  it("makes the spells of both go off from it, at any distance", () => {
    const d = laid(fight(by(8)), by(6));
    expect(why(d, "Terre du Milieu", by(1))).toBe("lanceAim");
    expect(why(d, "Terre du Milieu", by(6))).toBeNull();
    // In hand, the spell has its own range.
    expect(why(fight(by(8)), "Terre du Milieu", by(8))).toBe("range");
    expect(lance(cast(d, "Terre du Milieu", by(6)))).toBe(key(by(6)));
    expect(lance(cast(d, "Ydra", by(6)))).toBe("hand");
  });
  it("comes back when an enemy breaks it", () => {
    const d = endTurn(laid(fight(by(1)), by(2)));
    const l = lanceIn(d, 0)!;
    const weak: Duel = { ...d, players: d.players.map((t) => ({ ...t, mates: t.mates.map((m) => ({ ...m, hp: 1 })) })) };
    const after = cast(weak, "Pression", l.at);
    expect(lance(after)).toBe("hand");
  });
});

describe("what the Lance does for its owner", () => {
  it("guards who holds it, and the friends around it on the ground", () => {
    const hit = (d: Duel) => full(endTurn(d), "Pression", A).event.hurt.find((h) => h.id === 0)!.n;
    const [plain, held] = [hit(laid(fight(by(1)), by(-3))), hit(fight(by(1)))];
    expect(Math.abs(held - plain * 0.85)).toBeLessThan(1);
    expect(Math.abs(hit(laid(fight(by(1)), by(-1))) - plain * 0.9)).toBeLessThan(1);
  });
});

describe("spells of the Forgelance", () => {
  it("Charge Héroïque runs, strikes, and pushes as far as it ran", () => {
    const d = fight(by(4));
    const r = full(d, "Charge Héroïque", by(4));
    expect(key(me(r.duel).at)).toBe(key(by(3)));
    expect(key(foe(r.duel).at)).toBe(key(by(8)));
    expect(r.event.hurt[0].n).toBe(31);
  });
  it("Lance-cyclone lays the Lance, goes to it, and pushes who was on the line", () => {
    const d = fight(by(2));
    expect(why(d, "Lance-cyclone", by(2))).toBe("occupied");
    const r = full(d, "Lance-cyclone", by(3));
    expect(r.event.hurt[0].n).toBeGreaterThan(30);
    expect(lance(r.duel)).toBe(key(by(3)));
  });
  it("Javelot-foudre jumps to the closest enemy beside", () => {
    const two = newDuel({ heroes: [hero(FORGE), hero(IOP), hero(IOP), hero(IOP)], cells: [A, by(4), by(-2), by(4, 2)], walls: new Set(), first: 0 });
    const r = full(two, "Javelot-foudre", by(4));
    expect(r.event.hurt.map((h) => [h.id, h.n]).sort()).toEqual([[-1, 30], [-3, 30]].sort());
  });
  it("Jormun strikes along the line to the Lance and calls it back, or around both", () => {
    const d = laid(fight(by(3)), by(6));
    expect(full(d, "Jormun", by(6)).event.hurt[0].n).toBe(32);
    expect(lance(cast(d, "Jormun", by(6)))).toBe("hand");
    const near = laid(fight(by(5)), by(6));
    expect(full(near, "Jormun", A).event.hurt[0].n).toBe(28);
    expect(why(fight(by(5)), "Jormun", by(3))).toBe("range");
  });
  it("Parade strikes back and pushes who hits from beside, once", () => {
    const d = endTurn(cast(fight(by(1)), "Parade", A));
    expect(me(d).is.fixed).toBe(true);
    const r = full(d, "Pression", A);
    expect(r.event.notes).toContainEqual(expect.objectContaining({ id: -1, kind: "hurt", n: 28 }));
    expect(key(foe(r.duel).at)).toBe(key(by(4)));
    expect(me(r.duel).is.fixed).toBe(false);
    expect(r.duel.active.some((a) => a.who === 0 && a.spell === 23386)).toBe(false);
  });
  it("Parade calls the Lance back at the end of the turn too", () => {
    const d = laid(cast(fight(by(1)), "Parade", A), by(0, 3));
    expect(lance(d)).not.toBe("hand");
    expect(lance(endTurn(d))).toBe("hand");
  });
  it("Étreinte de Valkyr cuts each blow by a fixed amount and erodes who strikes", () => {
    const plain = full(endTurn(fight(by(1), hero(IOP, { atk: atk({ chars: five(900) }) }))), "Pression", A).event.hurt[0].n;
    const d = endTurn(cast(fight(by(1), hero(IOP, { atk: atk({ chars: five(900) }) })), "Étreinte de Valkyr", A));
    const r = full(d, "Pression", A);
    expect(plain - r.event.hurt[0].n).toBeGreaterThanOrEqual(80);
    expect(r.duel.active).toContainEqual(expect.objectContaining({ who: -1, stat: "erosion", value: 10 }));
  });
  it("Noa waits for a push against an obstacle", () => {
    const d = cast(newDuel({ heroes: [hero(FORGE), hero(IOP)], cells: [A, by(1)], walls: new Set([key(by(2))]), first: 0 }), "Noa", by(1));
    expect(d.active).toContainEqual(expect.objectContaining({ who: -1, stat: "noa" }));
    const r = full(d, "Javeline de Myr", by(1));
    expect(r.event.notes).toContainEqual(expect.objectContaining({ id: -1, kind: "hurt" }));
    expect(r.duel.active.some((a) => a.stat === "noa")).toBe(false);
  });
  it("Poinçon plants a stronger Lance and holds everybody around", () => {
    const d = cast(fight(by(3)), "Poinçon", by(2));
    const l = lanceIn(d, 0)!;
    expect(l.max).toBe(1470);
    expect(unitOf(d, l.n)!.aid.lock).toBeGreaterThanOrEqual(100);
    expect(foe(d).is.fixed).toBe(true);
    const later = endTurn(endTurn(d));
    expect(lanceIn(later, 0)!.max).toBe(735);
    expect(why(fight(by(3)), "Poinçon", A)).toBeNull();
  });
  it("Éclipse takes the Lance away, then casts the disc on the cell", () => {
    const d = cast(fight(by(4)), "Éclipse", by(4));
    expect(gripIn(d, me(d))).toBe("away");
    expect(why(d, "Terre du Milieu", by(1))).toBe("eclipse");
    expect(me(d).shield).toBe(400);
    const r = passTurn(endTurn(d), () => 0.5);
    expect(r.notes).toContainEqual(expect.objectContaining({ id: -1, kind: "hurt" }));
    expect(gripIn(r.duel, me(r.duel))).toBe("hand");
    const free = passTurn(endTurn(cast(fight(by(6)), "Éclipse", by(4))), () => 0.5).duel;
    expect(lance(free)).toBe(key(by(4)));
  });
  it("Éclipse on the caster's own cell shields and holds instead, and comes back sooner", () => {
    const cost = full(fight(by(2)), "Éclipse", A).duel;
    const wait = 5;
    let d = passTurn(endTurn(cost), () => 0.5).duel;
    expect(foe(d).is.grounded).toBe(true);
    expect(me(d).shield).toBeGreaterThanOrEqual(800);
    for (let t = 1; t < wait - 2; t++) d = endTurn(endTurn(d));
    expect(why(d, "Éclipse", A)).toBeNull();
  });
  it("Holmgang ends the turn, then pulls back whoever crosses its edge", () => {
    const d = full(fight(by(5)), "Holmgang", A).duel;
    expect([me(d).ap, me(d).mp, me(d).is.fixed]).toEqual([0, 0, true]);
    const w = walkIn(endTurn(d), -1, by(1), () => 0.5)!;
    expect(w.notes).toContainEqual(expect.objectContaining({ id: -1, kind: "hurt", n: 36 }));
    expect(dist(foe(w.duel).at, A)).toBe(1);
    // Once per enemy a turn.
    const out = walkIn(fresh(w.duel), -1, by(3), () => 0.5)!;
    expect(out.notes.filter((n) => n.kind === "hurt")).toEqual([]);
  });
  it("Renommée and Galanterie move whoever is aimed at, the first towards the Lance", () => {
    const d = laid(fight(by(3)), by(3, 4));
    expect(key(foe(cast(d, "Renommée", by(3))).at)).toBe(key(by(3, 2)));
  });
  it("Muspel strikes harder for each enemy near the Lance", () => {
    const d = laid(fight(by(3)), by(5));
    const r = full(d, "Muspel", by(5));
    expect(r.event.hurt[0].n).toBeGreaterThan(30);
    expect(lance(r.duel)).toBe("hand");
  });
  it("leaves no spell of the class aside", () => {
    const own = spellsOf(FORGE).filter((s) => !s.common);
    expect(own.filter((s) => !usable(s)).map((s) => s.name[0])).toEqual([]);
    expect(own.filter(partly).map((s) => s.name[0])).toEqual([]);
  });
  it("the computer plays the class", () => {
    const d = fight(by(5));
    const acts = think(d, { ms: 400 });
    expect(acts.some((a) => "spell" in a)).toBe(true);
    expect(unitAt(d, A)).toBeTruthy();
  });
});
