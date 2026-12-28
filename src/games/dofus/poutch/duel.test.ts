import { describe, expect, it } from "vitest";
import type { Attacker } from "./damage";
import { castIn, endTurn, foesOf, heroId, newDuel, refusalIn, unitOf, unitsOf, usable, walkIn, type Duel, type Hero } from "./duel";
import { at, key, type Cell } from "./grid";
import { NO_AID, type Sheet } from "./sheet";
import { spellsOf } from "./spells";

const five = (n: number) => ({ neutral: n, earth: n, fire: n, water: n, air: n });
const atk = (p: Partial<Attacker> = {}): Attacker => ({ chars: five(300), power: 100, damage: 0, elementDamage: five(0), critDamage: 0, spellPct: 0, weaponPct: 0, meleePct: 0, rangedPct: 0, pushDamage: 0, level: 200, ...p });
const sheet = (p: Partial<Sheet> = {}): Sheet => ({ ap: 11, mp: 5, range: 2, crit: 0, summons: 3, life: 3000, init: 100, atk: atk(), res: { pct: five(0), flat: five(0), push: 0, crit: 0, melee: 0, ranged: 0 }, aid: NO_AID, ...p });
const SACRI = 11, IOP = 8, OSA = 2;
const hero = (cls: number, p: Partial<Sheet> = {}): Hero => ({ cls: String(cls), sheet: sheet(p), spells: spellsOf(cls) });
const A = at(2, 10);
const by = (dx: number, dy = 0): Cell => ({ x: A.x + dx, y: A.y + dy });
const fight = (a: Hero, b: Hero, to = by(1)): Duel => newDuel({ heroes: [a, b], cells: [A, to], walls: new Set(), first: 0 });
const spell = (h: Hero, name: string) => h.spells.find((s) => s.name[0] === name)!;
const half = () => 0.5;

describe("a duel", () => {
  it("starts with everybody at full life, the quicker one first", () => {
    const d = newDuel({ heroes: [hero(SACRI), hero(IOP, { init: 900, life: 2500 })], cells: [A, by(4)], walls: new Set() });
    expect(d).toMatchObject({ playing: 1, turn: 1, over: null });
    expect(unitsOf(d).map((u) => [u.id, u.hp])).toEqual([[heroId(0), 3000], [heroId(1), 2500]]);
  });
  it("takes the life of the one it hits, less its resistances, and spends the AP", () => {
    const s = hero(SACRI);
    const deal = (h: Hero) => { const d = fight(s, h); const r = castIn(d, heroId(0), spell(s, "Absorption"), by(1), half); return 3000 - unitOf(r.duel, heroId(1))!.hp; };
    const bare = deal(hero(IOP));
    expect(bare).toBeGreaterThan(80);
    expect(deal(hero(IOP, { res: { pct: five(50), flat: five(0), push: 0, crit: 0, melee: 0, ranged: 0 } }))).toBeLessThanOrEqual(bare / 2 + 1);
    const d = castIn(fight(s, hero(IOP)), heroId(0), spell(s, "Absorption"), by(1), half).duel;
    expect(unitOf(d, heroId(0))!.ap).toBe(8);
  });
  it("hurts the caster too when an obstacle stops its way back, like in the game", () => {
    // Coussinets, 28/12/2026: both fighters lost 84 with 37 pushback damage, two cells each.
    const cat = hero(6, { atk: atk({ pushDamage: 37 }) });
    const cast = (walls: Cell[]) => {
      const d = newDuel({ heroes: [cat, hero(IOP)], cells: [A, by(2)], walls: new Set(walls.map(key)), first: 0 });
      const r = castIn(d, heroId(0), spell(cat, "Coussinets"), by(2), half);
      return { me: 3000 - unitOf(r.duel, heroId(0))!.hp, push: r.event.hurt[0].push };
    };
    expect(cast([by(-1), by(3)])).toEqual({ me: 84, push: 84 });
    expect(cast([])).toEqual({ me: 0, push: 0 });
  });
  it("gives back half of the life stolen, never above the maximum", () => {
    const s = hero(SACRI);
    const start = fight(s, hero(IOP));
    const full = castIn(start, heroId(0), spell(s, "Hémorragie"), by(1), half);
    expect(unitOf(full.duel, heroId(0))!.hp).toBe(3000);
    const hurt = { ...start, players: [{ ...start.players[0], hp: 1000 }, start.players[1]] } as Duel;
    const r = castIn(hurt, heroId(0), spell(s, "Hémorragie"), by(1), half);
    const lost = 3000 - unitOf(r.duel, heroId(1))!.hp;
    expect(unitOf(r.duel, heroId(0))!.hp).toBe(1000 + Math.floor(lost / 2));
  });
  it("hits harder on a critical hit, by the luck of the draw", () => {
    const s = hero(SACRI, { crit: 40 });
    const shot = (n: number) => castIn(fight(s, hero(IOP)), heroId(0), spell(s, "Absorption"), by(1), () => n).event;
    expect([shot(0).crit, shot(0.99).crit]).toEqual([true, false]);
    expect(shot(0).hurt[0].n).toBeGreaterThan(shot(0.99).hurt[0].n - 11);
  });
  it("walks around the others and only as far as the MP go", () => {
    // Light on its feet: the enemy beside does not hold it back.
    const d = fight(hero(SACRI, { aid: { ...NO_AID, flee: 99 } }), hero(IOP));
    expect(walkIn(d, heroId(0), by(6))).toBeNull();
    const w = walkIn(d, heroId(0), by(2))!;
    expect(w.mp).toBe(4);
    expect(unitOf(w.duel, heroId(0))).toMatchObject({ at: by(2), mp: 1 });
  });
  it("refuses what the game refuses", () => {
    const s = hero(SACRI);
    const d = fight(s, hero(IOP), by(4));
    expect(refusalIn(d, heroId(0), spell(s, "Hémorragie"), by(-9))).toBe("range");
    expect(refusalIn({ ...d, walls: new Set([`${by(2).x},${by(2).y}`]) }, heroId(0), spell(s, "Absorption"), by(4))).toBe("sight");
  });
  it("passes the turn: AP and MP come back, and the round counts both players", () => {
    const s = hero(SACRI);
    let d = castIn(fight(s, hero(IOP)), heroId(0), spell(s, "Absorption"), by(1), half).duel;
    d = endTurn(d);
    expect(d).toMatchObject({ playing: 1, turn: 1 });
    d = endTurn(d);
    expect(d).toMatchObject({ playing: 0, turn: 2 });
    expect(unitOf(d, heroId(0))!.ap).toBe(11);
  });
  it("keeps a bonus for as many turns of its caster, whatever the other plays", () => {
    const i = hero(IOP);
    let d = castIn(fight(i, hero(SACRI)), heroId(0), spell(i, "Puissance"), A, half).duel;
    const power = () => unitOf(d, heroId(0))!.atk.power;
    expect(power()).toBeGreaterThan(100);
    const turns = spell(i, "Puissance").buffs[0].duration;
    for (let n = 1; n < turns; n++) { d = endTurn(endTurn(d)); expect(power()).toBeGreaterThan(100); }
    // It covers the turn of the other player too, and goes when its caster starts again.
    d = endTurn(d);
    expect(power()).toBeGreaterThan(100);
    d = endTurn(d);
    expect(power()).toBe(100);
  });
  it("puts summons on both sides, which can be hit and die", () => {
    const o = hero(OSA), s = hero(SACRI);
    let d = fight(o, s, by(4));
    const born = castIn(d, heroId(0), spell(o, "Tofu"), by(1), half);
    expect(born.event.born).toHaveLength(1);
    d = endTurn(born.duel);
    const tofu = foesOf(d, 1).find((u) => !u.hero)!;
    expect(tofu.hp).toBeGreaterThan(0);
    d = { ...d, players: [{ ...d.players[0], mates: d.players[0].mates.map((m) => ({ ...m, hp: 1 })) }, d.players[1]] };
    const r = castIn(d, heroId(1), spell(s, "Absorption"), by(1), half);
    expect(r.event.dead).toEqual([tofu.id]);
    expect(foesOf(r.duel, 1)).toHaveLength(1);
  });
  it("lets the other side summon with numbers of its own", () => {
    const o = hero(OSA);
    let d = castIn(fight(o, hero(OSA), by(4)), heroId(0), spell(o, "Tofu"), by(1), half).duel;
    d = castIn(endTurn(d), heroId(1), spell(o, "Tofu"), by(5), half).duel;
    const ids = unitsOf(d).map((u) => u.id);
    expect(new Set(ids).size).toBe(4);
  });
  it("moves the summons of the other side too when a spell pushes everybody", () => {
    const o = hero(OSA), i = hero(IOP);
    let d = endTurn(castIn(fight(o, i, by(4)), heroId(0), spell(o, "Tofu"), by(2), half).duel);
    const push = i.spells.find((s) => usable(s) && s.moves.some((m) => m.kind === "push" && m.enemy && !m.when) && s.range.max >= 2 && s.level <= 200)!;
    d = { ...d, players: [d.players[0], { ...d.players[1], at: by(3) }] };
    const before = foesOf(d, 1).find((u) => !u.hero)!.at;
    const r = castIn(d, heroId(1), push, by(2), half);
    const after = unitsOf(r.duel).find((u) => u.side === 0 && !u.hero);
    expect(!after || after.at.x !== before.x || r.event.hurt.some((h) => h.push)).toBe(true);
  });
  it("ends when a hero has no life left", () => {
    const s = hero(SACRI);
    const d = fight(s, hero(IOP, { life: 10 }));
    expect(castIn(d, heroId(0), spell(s, "Absorption"), by(1), half).duel.over).toBe(0);
  });
});
