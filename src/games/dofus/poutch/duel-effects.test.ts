import { describe, expect, it } from "vitest";
import type { Attacker } from "./damage";
import { castIn, endTurn, foesOf, heroId, laidFor, newDuel, passTurn, refusalIn, roadsOf, unitOf, usable, veiled, walkIn, type Duel, type Hero } from "./duel";
import { joined } from "./duel-effects";
import { at, type Cell } from "./grid";
import { NO_AID, type Aid, type Sheet } from "./sheet";
import { partly, spellsOf, waitOf } from "./spells";

const five = (n: number) => ({ neutral: n, earth: n, fire: n, water: n, air: n });
const atk = (p: Partial<Attacker> = {}): Attacker => ({ chars: five(300), power: 100, damage: 0, elementDamage: five(0), critDamage: 0, spellPct: 0, weaponPct: 0, meleePct: 0, rangedPct: 0, pushDamage: 0, level: 200, ...p });
const sheet = (p: Partial<Sheet> = {}): Sheet => ({ ap: 11, mp: 5, range: 2, crit: 0, summons: 3, life: 3000, init: 100, atk: atk(), res: { pct: five(0), flat: five(0), push: 0, crit: 0, melee: 0, ranged: 0 }, aid: NO_AID, ...p });
const hero = (cls: number, p: Partial<Sheet> = {}): Hero => ({ cls: String(cls), sheet: sheet(p), spells: spellsOf(cls) });
const aid = (p: Partial<Aid>): Aid => ({ ...NO_AID, ...p });
const [FECA, OSA, SRAM, XEL, ENI, IOP, CRA, SACRI] = [1, 2, 4, 5, 7, 8, 9, 11];
const A = at(2, 10);
const by = (dx: number, dy = 0): Cell => ({ x: A.x + dx, y: A.y + dy });
const fight = (a: Hero, b: Hero, to = by(1)): Duel => newDuel({ heroes: [a, b], cells: [A, to], walls: new Set(), first: 0 });
const spell = (h: Hero, name: string) => { const s = h.spells.find((x) => x.name[0] === name); if (!s) throw new Error(name); return s; };
const half = () => 0.5;
const me = (d: Duel) => unitOf(d, heroId(0))!;
const foe = (d: Duel) => unitOf(d, heroId(1))!;
const wounded = (d: Duel, hp: number, side: 0 | 1 = 0): Duel => ({ ...d, players: d.players.map((t, i) => (i === side ? { ...t, hp } : t)) as Duel["players"] });
/** Plays a spell of the hero of the first side. */
const cast = (d: Duel, name: string, aim: Cell, roll: (() => number) | null = half) => castIn(d, heroId(0), spell(d.players[0].hero, name), aim, roll);

describe("heals and shields", () => {
  it("heals with the characteristic of the element and the heal bonus, up to the full life", () => {
    const e = hero(ENI, { aid: aid({ heal: 50 }) });
    // Mot Interdit: 46 to 50 of water. 48 x (1 + 300 / 100) + 50 = 242.
    const r = cast(wounded(fight(e, hero(IOP), by(4)), 1000), "Mot Interdit", A);
    expect(me(r.duel).hp).toBe(1242);
    expect(r.event.notes).toMatchObject([{ id: 0, kind: "heal", n: 242 }]);
    expect(me(cast(wounded(fight(e, hero(IOP), by(4)), 2950), "Mot Interdit", A).duel).hp).toBe(3000);
  });
  it("hurts an enemy with the same spell, without healing it", () => {
    const r = cast(fight(hero(ENI), hero(IOP), by(4)), "Mot Interdit", by(4));
    expect(foe(r.duel).hp).toBeLessThan(3000);
    expect(r.event.notes).toEqual([]);
  });
  it("heals a share of the full life", () => {
    // Fontaine de Jouvence: 10 % at once, then 10 % more at the end of the turn for whoever stays in the glyph.
    const r = cast(wounded(fight(hero(ENI), hero(IOP), by(8)), 1000), "Fontaine de Jouvence", A);
    expect(me(r.duel).hp).toBe(1300);
    expect(me(endTurn(r.duel)).hp).toBe(1600);
  });
  it("puts a shield worth a share of the level, which takes the blows first", () => {
    const s = hero(SACRI), i = hero(IOP);
    let d = cast(fight(i, s), "Détermination", A).duel;
    expect(me(d)).toMatchObject({ shield: 600, hp: 3000 });
    d = endTurn(d);
    const r = castIn(d, heroId(1), spell(s, "Absorption"), A, half);
    const n = r.event.hurt[0].n;
    expect(n).toBeGreaterThan(80);
    expect(me(r.duel)).toMatchObject({ shield: 600 - n, hp: 3000 });
    expect(r.event.hurt[0].soak).toBe(n);
    // One turn: it is over when its caster plays again.
    expect(me(endTurn(r.duel)).shield).toBe(0);
  });
  it("takes less damage behind a reduction, for as long as it lasts", () => {
    const f = hero(FECA), s = hero(SACRI);
    const hit = (d: Duel) => castIn(d, heroId(1), spell(s, "Absorption"), A, half).event.hurt[0].n;
    const bare = hit(endTurn(fight(f, s)));
    const d = endTurn(cast(fight(f, s), "Bouclier Féca", A).duel);
    expect(hit(d) / bare).toBeCloseTo(0.7, 1);
    expect(hit(endTurn(endTurn(d))) / bare).toBeCloseTo(0.7, 1);
    expect(hit(endTurn(endTurn(endTurn(endTurn(d)))))).toBe(bare);
  });
});

describe("AP and MP taken away", () => {
  const xel = (loss: number) => hero(XEL, { aid: aid({ apLoss: loss }) });
  it("depends on the removal of one and the dodge of the other, point by point", () => {
    const taken = (loss: number, dodge: number, luck: number) => { const d = fight(xel(loss), hero(IOP, { aid: aid({ apDodge: dodge }) }), by(3)); return 11 - foe(cast(d, "Horloge", by(3), () => luck).duel).ap; };
    expect([taken(100, 100, 0.4), taken(100, 100, 0.6)]).toEqual([2, 0]);
    // Never sure, never hopeless: 90 % at most, 10 % at least.
    expect([taken(900, 1, 0.89), taken(900, 1, 0.95), taken(1, 900, 0.09), taken(1, 900, 0.2)]).toEqual([2, 0, 2, 0]);
  });
  it("lasts for the turn of the one who lost them", () => {
    const d = cast(fight(xel(100), hero(IOP), by(3)), "Horloge", by(3), () => 0).duel;
    expect(foe(endTurn(d)).ap).toBe(9);
    expect(foe(endTurn(endTurn(d))).ap).toBe(11);
  });
  it("counts on the average when the computer thinks ahead", () => {
    const n = 11 - foe(cast(fight(xel(100), hero(IOP, { aid: aid({ apDodge: 100 }) }), by(3)), "Horloge", by(3), null).duel).ap;
    expect(n).toBeGreaterThan(0.8);
    expect(n).toBeLessThan(1);
  });
  it("tells the chance of taking at least one, and how many at most, before the dice roll", () => {
    const d = fight(xel(100), hero(IOP, { aid: aid({ apDodge: 100 }) }), by(3));
    expect(cast(d, "Horloge", by(3), null).event.notes.filter((n) => n.kind === "ap" && n.id === -1)).toMatchObject([{ odds: { max: 2, chance: 0.5 } }]);
    expect(cast(d, "Horloge", by(3), () => 0).event.notes.every((n) => !n.odds)).toBe(true);
    // Two lines on the same fighter read as one: 1 to 3, unless both miss.
    const n = { id: -1, at: A, kind: "mp" as const, n: -0.5, spell: 1, by: "spell" as const };
    expect(joined([{ ...n, odds: { max: 1, chance: 0.5 } }, { ...n, odds: { max: 2, chance: 0.5 } }, { ...n, n: -1 }])).toMatchObject([{ n: -1, odds: { max: 3, chance: 0.75 } }, { n: -1 }]);
  });
  it("gives back all the AP and MP at the end of a turn, so that the next removal counts from the full amount", () => {
    const x = xel(100);
    const d = endTurn(cast(fight(x, hero(IOP), by(3)), "Horloge", by(3)).duel);
    expect(me(d).ap).toBe(11);
  });
  it("lowers a characteristic of the enemy, and gives what is stolen", () => {
    const r = cast(fight(hero(SRAM), hero(IOP)), "Pillage", by(1));
    expect(foe(r.duel).atk.chars.water).toBe(200);
    expect(me(r.duel).atk.chars.water).toBe(400);
  });
});

describe("poisons", () => {
  it("bite at the start of each turn of the victim, past the turn of the caster", () => {
    const r = cast(fight(hero(SRAM), hero(IOP), by(3)), "Arsenic", by(3));
    expect(foe(r.duel).hp).toBe(3000);
    const one = passTurn(r.duel, half);
    const n = 3000 - foe(one.duel).hp;
    expect(n).toBeGreaterThan(50);
    expect(one.notes).toMatchObject([{ id: heroId(1), kind: "hurt", n }]);
    const two = endTurn(endTurn(one.duel));
    expect(3000 - foe(two).hp).toBe(2 * n);
    expect(3000 - foe(endTurn(endTurn(two))).hp).toBe(2 * n);
  });
  it("can end the fight", () => {
    const r = cast(wounded(fight(hero(SRAM), hero(IOP), by(3)), 5, 1), "Arsenic", by(3));
    expect(endTurn(r.duel).over).toBe(0);
  });
});

describe("tackling", () => {
  const pair = (lock: number, flee: number, to = by(1)) => fight(hero(SACRI, { mp: 6, ap: 10, aid: aid({ flee }) }), hero(IOP, { aid: aid({ lock }), atk: atk({ chars: five(0) }) }), to);
  // The agility of 300 of the runner is worth 30 of flee.
  it("costs half of the AP and MP at equal values, nothing at twice as much", () => {
    const w = walkIn(pair(30, 0), 0, by(-1))!;
    expect(w).toMatchObject({ mp: 4, ap: 5 });
    expect(me(w.duel)).toMatchObject({ mp: 2, ap: 5 });
    expect(walkIn(pair(14, 0), 0, by(-1))).toMatchObject({ mp: 1, ap: 0 });
  });
  it("costs nothing away from the enemies, nor to who cannot be tackled", () => {
    expect(walkIn(pair(300, 0, by(4)), 0, by(-1))).toMatchObject({ mp: 1, ap: 0 });
    const s = hero(SACRI);
    const d = cast(fight(s, hero(IOP, { aid: aid({ lock: 500 }) })), "Fluctuation", A).duel;
    expect(walkIn(d, 0, by(-1))).toMatchObject({ mp: 1, ap: 0 });
  });
  it("shortens the walks that can be reached, and picks the road that costs the least", () => {
    const far = roadsOf(pair(30, 0), 0);
    expect(far.get(`${by(-3).x},${by(-3).y}`)?.n).toBe(6);
    expect(far.has(`${by(-4).x},${by(-4).y}`)).toBe(false);
  });
});

describe("traps and glyphs", () => {
  it("lays a trap nobody sees across, which goes off under the feet of the enemy and ends its walk", () => {
    const s = hero(SRAM);
    let d = cast(fight(s, hero(IOP), by(5)), "Piège Sournois", by(3)).duel;
    expect(d.traps).toHaveLength(1);
    expect(laidFor(d, 1)).toHaveLength(0);
    expect(veiled(d, 1).traps).toHaveLength(0);
    expect(refusalIn(d, 0, spell(s, "Piège Sournois"), by(3))).not.toBeNull();
    d = endTurn(d);
    const w = walkIn(d, heroId(1), by(2), half)!;
    expect(w.duel.traps).toHaveLength(0);
    expect(foe(w.duel).hp).toBeLessThan(3000);
    expect(w.sprung).toHaveLength(1);
    expect(foe(w.duel).at).not.toEqual(by(2));
  });
  it("hurts everyone of the side across that a trap reaches, summons included", () => {
    const o = hero(OSA), s = hero(SRAM);
    let d = endTurn(castIn(fight(o, s, by(6)), 0, spell(o, "Tofu"), by(1), half).duel);
    const trap = spell(s, "Piège Sournois");
    d = castIn(d, heroId(1), trap, by(2), half).duel;
    d = endTurn(d);
    const tofu = foesOf(d, 1).find((u) => !u.hero)!;
    const w = walkIn(d, tofu.id, by(2), half)!;
    expect(w.notes.some((n) => n.id === tofu.id && n.kind === "hurt")).toBe(true);
    expect(me(w.duel).hp).toBe(3000);
  });
  it("hurts at the start of the turn whoever stands in the glyph, for as many turns as the data says", () => {
    let d = cast(fight(hero(FECA), hero(IOP), by(3)), "Vallée", by(3)).duel;
    expect(d.grounds.length).toBeGreaterThan(0);
    expect(foe(d)).toMatchObject({ hp: 3000, range: 2 - 6 });
    d = endTurn(d);
    const n = 3000 - foe(d).hp;
    expect(n).toBeGreaterThan(80);
    d = endTurn(endTurn(d));
    expect(3000 - foe(d).hp).toBe(2 * n);
    d = endTurn(d);
    expect(d.grounds).toHaveLength(0);
    expect(foe(d).range).toBe(2);
  });
  it("plays a single elemental glyph a turn", () => {
    const f = hero(FECA);
    const d = cast(fight(f, hero(IOP), by(3)), "Vallée", by(3)).duel;
    expect(refusalIn(d, 0, spell(f, "Terre Brûlée"), by(3))).toBe("glyph");
    expect(refusalIn(endTurn(endTurn(d)), 0, spell(f, "Terre Brûlée"), by(2))).toBeNull();
  });
  it("takes AP from who starts its turn in the glyph", () => {
    const d = passTurn(cast(fight(hero(FECA), hero(IOP), by(3)), "Terre Battue", by(3)).duel, () => 0);
    expect(foe(d.duel).ap).toBe(8);
  });
  it("leaves out the spells that carry", () => {
    expect(usable(spell(hero(SRAM), "Piège Sournois"))).toBe(true);
    expect(usable(spell(hero(CRA), "Flèche Harcelante"))).toBe(true);
    expect(usable(spell(hero(OSA), "Laisse Spirituelle"))).toBe(true);
  });
});

describe("states that let nothing through, and turns to wait", () => {
  it("Duel: out of reach from afar, open up close, and nobody walks", () => {
    const i = hero(IOP), c = hero(CRA);
    const d = endTurn(cast(fight(i, c), "Duel", by(1)).duel);
    expect(foe(d).mp).toBe(0);
    const strike = (name: string) => castIn(d, heroId(1), spell(c, name), A, half).event.hurt[0]?.n ?? 0;
    expect(d.players[0].hero.spells.some((s) => s.name[0] === "Emprise")).toBe(true);
    expect(me(d).guard).toEqual({ melee: 0, ranged: 100 });
    expect(foe(d).guard.ranged).toBe(100);
    expect(strike("Flèche Glacée")).toBeGreaterThan(0);
  });
  it("Emprise: nothing gets through at all", () => {
    const i = hero(IOP);
    const d = cast(fight(i, hero(CRA)), "Emprise", by(1)).duel;
    expect(castIn(d, 0, spell(i, "Pression"), by(1), half).event.hurt.reduce((n, h) => n + h.n, 0)).toBe(0);
    expect(foe(endTurn(d)).mp).toBe(0);
    // Over when its caster plays again.
    expect(foe(endTurn(endTurn(d))).guard).toEqual({ melee: 0, ranged: 0 });
  });
  it("counts the turns before a spell comes back", () => {
    const s = { id: 1, cooldown: 3, firstTurn: 0 };
    expect([5, 6, 7, 8].map((turn) => waitOf(s, turn, [{ spell: 1, turn: 2 }, { spell: 1, turn: 5 }]))).toEqual([3, 2, 1, 0]);
    expect(waitOf(s, 4, [])).toBe(0);
    expect(waitOf({ ...s, firstTurn: 1 }, 1, [])).toBe(1);
  });
  it("tells the spells it only plays in part", () => {
    expect(partly(spellsOf(10).find((s) => s.name[0] === "Sacrifice Vaudou")!)).toBe(false);
    // Its states are all played now.
    expect(partly(spell(hero(IOP), "Duel"))).toBe(false);
    expect(partly(spell(hero(IOP), "Couperet"))).toBe(false);
  });
});
