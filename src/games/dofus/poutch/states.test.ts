import { describe, expect, it } from "vitest";
import { think } from "./brain";
import type { Attacker } from "./damage";
import { bumped, castIn, endTurn, foesOf, heroId, limitIn, newDuel, refusalIn, roadsOf, strikeIn, unitOf, veiled, walkIn, type Duel, type Hero } from "./duel";
import type { State } from "../spell-damage";
import { at, key, type Cell } from "./grid";
import { NO_AID, type Aid, type Sheet } from "./sheet";
import { spellsOf, type SimSpell } from "./spells";
import { steadyClock } from "./steady-clock";

steadyClock();

const five = (n: number) => ({ neutral: n, earth: n, fire: n, water: n, air: n });
const atk = (p: Partial<Attacker> = {}): Attacker => ({ chars: five(300), power: 100, damage: 0, elementDamage: five(0), critDamage: 0, spellPct: 0, weaponPct: 0, meleePct: 0, rangedPct: 0, pushDamage: 0, level: 200, ...p });
const sheet = (p: Partial<Sheet> = {}): Sheet => ({ ap: 12, mp: 5, range: 2, crit: 0, summons: 3, life: 3000, init: 100, atk: atk(), res: { pct: five(0), flat: five(0), push: 0, crit: 0, melee: 0, ranged: 0 }, aid: NO_AID, ...p });
const hero = (cls: number, p: Partial<Sheet> = {}): Hero => ({ cls: String(cls), sheet: sheet(p), spells: spellsOf(cls) });
const aid = (p: Partial<Aid>): Aid => ({ ...NO_AID, ...p });
const [ENU, SRAM, ENI, IOP, CRA, SADI, SACRI, PANDA] = [3, 4, 7, 8, 9, 10, 11, 12];
const A = at(2, 10);
const by = (dx: number, dy = 0): Cell => ({ x: A.x + dx, y: A.y + dy });
const fight = (a: Hero, b: Hero, to = by(1)): Duel => newDuel({ heroes: [a, b], cells: [A, to], walls: new Set(), first: 0 });
const spell = (h: Hero, name: string) => { const s = h.spells.find((x) => x.name[0] === name); if (!s) throw new Error(name); return s; };
const half = () => 0.5;
const me = (d: Duel) => unitOf(d, heroId(0))!;
const foe = (d: Duel) => unitOf(d, heroId(1))!;
const wounded = (d: Duel, hp: number, side: 0 | 1 = 0): Duel => ({ ...d, players: d.players.map((t, i) => (i === side ? { ...t, hp } : t)) });
const cast = (d: Duel, name: string, aim: Cell, id = d.playing) => castIn(d, heroId(id), spell(d.players[id].hero, name), aim, half);
/** Puts a fighter in a state, whatever the spell. */
const put = (d: Duel, seat: number, stat: State, turns = 2): Duel => ({ ...d, active: [...d.active, { who: heroId(seat), seat: 0, stat, value: 1, turns, wait: 0, spell: 1, n: 0 }] });

describe("states that hold in place", () => {
  it("Gravity: no jump, no teleport, no swap, but a push still works", () => {
    const i = hero(IOP);
    const d = put(fight(i, hero(IOP), by(2)), 0, "grounded");
    expect(limitIn(d, me(d), spell(i, "Bond"))).toBe("grounded");
    expect(refusalIn(d, 0, spell(i, "Bond"), by(0, 1))).toBe("grounded");
    const p = hero(PANDA);
    const pushed = cast(put(fight(p, hero(IOP)), 1, "grounded"), "Souffle Alcoolisé", by(1)).duel;
    expect(key(foe(pushed).at)).not.toBe(key(by(1)));
  });
  it("Duel puts both fighters under Gravity", () => {
    const d = cast(fight(hero(IOP), hero(CRA)), "Duel", by(1)).duel;
    expect([me(d).is.grounded, foe(d).is.grounded]).toEqual([true, true]);
  });
  it("Stabilisation: neither pushed nor swapped, and nobody is tackled", () => {
    const p = hero(PANDA);
    const d = cast(fight(p, hero(IOP)), "Stabilisation", by(1)).duel;
    expect([foe(d).is.steady, foe(d).is.grounded]).toEqual([true, true]);
    expect(key(foe(cast(d, "Souffle Alcoolisé", by(1)).duel).at)).toBe(key(by(1)));
    const strong = fight(hero(SADI), hero(IOP, { aid: aid({ lock: 10 }) }));
    const cost = (x: Duel) => { const r = roadsOf(x, 0).get(key(by(-1)))!; return r.ap + r.n - r.cells; };
    expect(cost(strong)).toBeGreaterThan(0);
    expect(cost(put(strong, 1, "rooted"))).toBe(0);
    expect(cost(put(strong, 0, "rooted"))).toBe(0);
  });
  it("Unmovable and Unshakable: a push moves nobody", () => {
    for (const s of ["fixed", "steady"] as const) expect(key(foe(cast(put(fight(hero(PANDA), hero(IOP)), 1, s), "Souffle Alcoolisé", by(1)).duel).at)).toBe(key(by(1)));
  });
  it("leaves its own legs to who is held", () => {
    for (const s of ["grounded", "rooted", "fixed", "steady"] as const) expect(walkIn(put(fight(hero(IOP), hero(IOP), by(6)), 0, s), 0, by(0, 1))).not.toBeNull();
  });
});

describe("states that take something away", () => {
  it("a Pacifist deals nothing, neither by its spells nor by its poisons", () => {
    const d = put(fight(hero(IOP), hero(CRA)), 0, "peaceful");
    expect(cast(d, "Pression", by(1)).event.hurt.reduce((n, h) => n + h.n, 0)).toBe(0);
    expect(strikeIn(d, me(d), spell(d.players[0].hero, "Pression"), by(1)).hits.every((h) => !h.normal?.avg)).toBe(true);
  });
  it("an Unhealable gets no life back", () => {
    const d = wounded(fight(hero(ENI), hero(IOP), by(4)), 1000);
    expect(me(cast(d, "Mot Interdit", A).duel).hp).toBeGreaterThan(1000);
    expect(me(cast(put(d, 0, "unhealable"), "Mot Interdit", A).duel).hp).toBe(1000);
  });
  it("Précipitation takes the weapon away, not the spells", () => {
    const i = hero(IOP);
    const d = put(fight(i, hero(CRA)), 0, "disarmed");
    const weapon = { ...spell(i, "Pression"), id: -7, weapon: true } as unknown as SimSpell;
    expect(limitIn(d, me(d), weapon)).toBe("disarmed");
    expect(limitIn(d, me(d), spell(i, "Pression"))).toBeNull();
    // The game says so: the state goes to an ally, never to the caster.
    expect(me(cast(fight(i, hero(CRA)), "Précipitation", A).duel).is.disarmed).toBe(false);
    const four = newDuel({ heroes: [i, hero(CRA), hero(SADI), hero(CRA)], cells: [A, by(6), by(1), by(6, 1)], walls: new Set(), first: 0 });
    expect(unitOf(cast(four, "Précipitation", by(1)).duel, heroId(2))!.is.disarmed).toBe(true);
  });
  it("every blow takes 10% of itself from the highest life, more with erosion", () => {
    const i = hero(IOP);
    const d = fight(i, hero(CRA));
    const plain = cast(d, "Pression", by(1));
    const n = plain.event.hurt[0].n;
    expect(foe(plain.duel).max).toBe(3000 - Math.floor(n / 10));
    const again = cast(plain.duel, "Pression", by(1));
    expect(foe(plain.duel).max - foe(again.duel).max).toBe(Math.floor(again.event.hurt[0].n * 0.2));
  });
  it("heals less who receives less", () => {
    const d = wounded(fight(hero(ENI), hero(IOP), by(4)), 1000);
    const less: Duel = { ...d, active: [{ who: 0, seat: 1, stat: "healTaken", value: -50, turns: 2, wait: 0, spell: 1, n: 0 }] };
    const got = (x: Duel) => me(cast(x, "Mot Interdit", A).duel).hp - 1000;
    expect(got(less)).toBe(Math.floor(got(d) / 2));
  });
  it("Vitalité gives life with its points, and takes it back without killing", () => {
    let d = cast(wounded(fight(hero(IOP), hero(CRA), by(8)), 100), "Vitalité", A).duel;
    expect([me(d).hp, me(d).max]).toEqual([700, 3600]);
    d = wounded(d, 50);
    for (let i = 0; i < 10; i++) d = endTurn(d);
    expect([me(d).hp, me(d).max]).toEqual([1, 3000]);
  });
  it("shortens the effects of an ally, except those nothing shortens", () => {
    const d = put(put(fight(hero(ENU), hero(IOP), by(2)), 1, "unhealable", 1), 1, "grounded", 2);
    const cut = cast(d, "Pelle Fantomatique", by(2)).duel;
    expect([foe(cut).is.unhealable, foe(cut).is.grounded]).toEqual([false, true]);
    const firm: Duel = { ...d, active: d.active.map((a) => ({ ...a, firm: true as const })) };
    expect(foe(cast(firm, "Pelle Fantomatique", by(2)).duel).is.unhealable).toBe(true);
  });
});

describe("invisibility", () => {
  const start = cast(fight(hero(SRAM), hero(CRA), by(6)), "Invisibilité", A).duel;
  const gone = walkIn(start, 0, by(0, 2))!.duel;
  it("shows the other side where it was last seen, and the truth to its own", () => {
    expect(me(start).is.hidden).toBe(true);
    expect(key(unitOf(veiled(gone, 1), 0)!.at)).toBe(key(A));
    expect(key(unitOf(veiled(gone, 0), 0)!.at)).toBe(key(by(0, 2)));
  });
  it("a blow shows where it stands, and the state ends with its next turn", () => {
    const at0 = me(gone).at;
    const hurt = castIn(endTurn(gone), heroId(1), spell(gone.players[1].hero, "Flèche Glacée"), at0, half);
    expect(hurt.event.hurt.length).toBe(1);
    expect(key(unitOf(veiled(hurt.duel, 1), 0)!.at)).toBe(key(at0));
    expect(me(endTurn(endTurn(gone))).is.hidden).toBe(false);
  });
  it("is found by who bumps into it, or by a spell that reveals", () => {
    const d = endTurn(gone);
    expect(key(unitOf(veiled(bumped(d, heroId(1), by(0, 2))!, 1), 0)!.at)).toBe(key(by(0, 2)));
    expect(bumped(fight(hero(IOP), hero(IOP), by(3)), 0, by(3))).toBeNull();
    const seen = castIn(d, heroId(1), spell(d.players[1].hero, "Sentinelle"), foe(d).at, half);
    expect(me(seen.duel).is.hidden).toBe(false);
    expect(seen.event.notes.some((n) => n.state === "seen")).toBe(true);
  });
  it("the computer aims at the last cell it saw, not at the hidden one", () => {
    const acts = think(endTurn(gone), { ms: 400 });
    const aims = acts.flatMap((a) => ("aim" in a ? [key(a.aim)] : []));
    expect(foesOf(gone, 1).length).toBe(1);
    expect(aims).not.toContain(key(by(0, 2)));
  });
});

describe("a computer under a state", () => {
  it("does not waste its turn striking as a Pacifist", () => {
    const d = put(fight(hero(IOP), hero(CRA), by(2)), 0, "peaceful");
    const hits = think(d, { ms: 400 }).filter((a) => "spell" in a && !!d.players[0].hero.spells.find((s) => s.id === a.spell)?.hits.length && !d.players[0].hero.spells.find((s) => s.id === a.spell)?.extras.length && !d.players[0].hero.spells.find((s) => s.id === a.spell)?.buffs.length && !d.players[0].hero.spells.find((s) => s.id === a.spell)?.moves.length);
    expect(hits).toEqual([]);
  });
  it("only plays what its state allows", () => {
    let d = put(fight(hero(SACRI), hero(IOP), by(5)), 0, "grounded");
    for (const a of think(d, { ms: 400 })) {
      if ("walk" in a) { d = walkIn(d, a.who, a.walk)!.duel; continue; }
      const s = unitOf(d, a.who)!.spells.find((x) => x.id === a.spell)!;
      expect(refusalIn(d, a.who, s, a.aim)).toBeNull();
      d = castIn(d, a.who, s, a.aim, null).duel;
    }
  });
});
