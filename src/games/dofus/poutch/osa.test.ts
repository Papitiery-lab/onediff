import { describe, expect, it } from "vitest";
import type { Attacker } from "./damage";
import { castIn, costIn, endTurn, heroId, newDuel, refusalIn, unitAt, unitOf, walkIn, type Duel, type Hero } from "./duel";
import { at, dist, key, type Cell } from "./grid";
import { NO_AID, type Sheet } from "./sheet";
import { creatureSpellsOf, partly, spellsOf } from "./spells";

const five = (n: number) => ({ neutral: n, earth: n, fire: n, water: n, air: n });
/** No characteristic nor bonus: a spell deals its base damage. */
const atk: Attacker = { chars: five(0), power: 0, damage: 0, elementDamage: five(0), critDamage: 0, spellPct: 0, weaponPct: 0, meleePct: 0, rangedPct: 0, level: 200 };
const sheet: Sheet = { ap: 60, mp: 6, range: 10, crit: 0, summons: 4, life: 4000, init: 100, atk, res: { pct: five(0), flat: five(0), push: 0, crit: 0, melee: 0, ranged: 0 }, aid: NO_AID };
const [OSA, CRA, IOP] = [2, 9, 8];
const hero = (cls: number): Hero => ({ cls: { [OSA]: "osamodas", [IOP]: "iop", [CRA]: "cra" }[cls]!, sheet, spells: spellsOf(cls) });
const A = at(2, 10);
const by = (dx: number, dy = 0): Cell => ({ x: A.x + dx, y: A.y + dy });
/** Seats: an Osamodas, a foe, an Iop of the same side, a second foe. */
const fight = (cells: Cell[] = [A, by(5)], foe = CRA, walls: Cell[] = [], summons = 4) => newDuel({ heroes: cells.map((_, i) => ({ ...hero([OSA, foe, IOP, CRA][i]), sheet: { ...sheet, summons } })), cells, walls: new Set(walls.map(key)), first: 0 });
const mate = (d: Duel, name: string) => d.players[0].mates.find((m) => m.creature.name[0] === name);
const play = (d: Duel, name: string, aim: Cell, who: number = heroId(0)) => {
  const u = unitOf(d, who)!;
  const s = u.spells.find((x) => x.name[0] === name)!;
  expect([name, s && refusalIn(d, u.id, s, aim)]).toEqual([name, null]);
  return castIn(d, u.id, s, aim, () => 0.5);
};
const cast = (d: Duel, name: string, aim: Cell, who?: number) => play(d, name, aim, who).duel;
const why = (d: Duel, name: string, aim: Cell, who = 0) => refusalIn(d, who, unitOf(d, who)!.spells.find((x) => x.name[0] === name)!, aim);
const of = (d: Duel, seat: number) => unitOf(d, heroId(seat))!;
const lost = (d: Duel, seat: number) => 4000 - of(d, seat).hp;
const until = (d: Duel, seat: number) => { do d = endTurn(d); while (d.playing !== seat); return d; };
const wound = (d: Duel, seat: number, hp: number): Duel => ({ ...d, players: d.players.map((t, i) => (i === seat ? { ...t, hp } : t)) });
const has = (d: Duel, id: number, stat: string) => d.active.some((a) => a.who === id && a.stat === stat);

describe("the spells of the Osamodas", () => {
  it("says none of them is left out, nor those of its creatures", () => {
    const own = spellsOf(OSA).filter((s) => !s.common);
    expect(own.filter(partly).map((s) => s.name[0])).toEqual([]);
    const beasts = [31154, 31156, 31155, 31157, 31158, 31159, 31160, 31161, 31162, 31164, 31163, 31165, 31166, 31168, 31167, 31169, 31174, 31175, 32198, 31178, 31179, 32222, 31180, 32225, 31182, 31183, 31184, 32211, 31172, 31173, 31442, 31170, 31171, 31441];
    expect(creatureSpellsOf(beasts).filter(partly).map((s) => s.name[0])).toEqual([]);
  });
  it("Serres du Vautour heals whoever strikes its target", () => {
    const d = wound(cast(fight([A, by(5), by(4, 1)]), "Serres du Vautour", by(5)), 2, 1000);
    const iop = unitOf(d, heroId(2))!;
    const before = lost(d, 1);
    const hit = cast({ ...d, playing: 2 }, "Pugilat", by(5), heroId(2));
    expect(of(hit, 2).hp - iop.hp).toBe(Math.floor((lost(hit, 1) - before) * 0.15));
    expect(of(hit, 2).hp).toBeGreaterThan(1000);
  });
  it("Cortège Sauvage makes the creatures cheaper, and they fall at the start of each turn", () => {
    const beast = cast(fight(), "Tofu", by(1));
    const d = cast(until(beast, 0), "Cortège Sauvage", A);
    expect(mate(d, "Tofu")).toBeDefined();
    expect(costIn(d, of(d, 0), of(d, 0).spells.find((s) => s.name[0] === "Tofu")!)).toBe(2);
    expect(costIn(d, of(d, 0), of(d, 0).spells.find((s) => s.name[0] === "Ventritofu")!)).toBe(3);
    const two = cast(cast(d, "Bouftou", by(0, 1)), "Ventritofu", by(0, -1));
    expect(two.players[0].mates).toHaveLength(3);
    const next = until(two, 0);
    expect(next.players[0].mates).toHaveLength(0);
    const last = until(cast(next, "Dragoune", by(0, 1)), 0);
    expect(last.players[0].mates).toHaveLength(0);
    expect(until(cast(last, "Crapipou", by(0, 1)), 0).players[0].mates).toHaveLength(1);
  });
  it("Pacte Bestial gives up the creatures for AP, damage and life", () => {
    let d = cast(cast(cast(fight(), "Tofu", by(1)), "Ventritofu", by(0, 1)), "Esprit Glouton", by(0, -1));
    const life = mate(d, "Tofu")!.hp + mate(d, "Ventritofu")!.hp;
    d = wound(until(d, 0), 0, 1000);
    const pact = cast(d, "Pacte Bestial", A);
    // The Gobgob is left out of it.
    expect(pact.players[0].mates.map((m) => m.creature.name[0])).toEqual(["Gobgob Glouton"]);
    expect(of(pact, 0).atk.finalPct).toBe(3 + 6);
    expect(of(pact, 0).full.ap).toBe(62);
    expect(of(pact, 0).hp).toBe(1000 + Math.floor(mate(d, "Tofu")!.hp * 0.3) + Math.floor(mate(d, "Ventritofu")!.hp * 0.3));
    expect(life).toBe(2000 + 3000);
    // A creature that comes is given up at once, and the pact lasts longer.
    const late = until(pact, 0);
    const more = cast(late, "Crocoléreux", by(1));
    expect(more.players[0].mates).toHaveLength(1);
    expect(of(more, 0).atk.finalPct).toBe(3 + 6 + 9);
    expect(more.active.find((a) => a.stat === "bestial")!.turns).toBe(3);
  });
  it("the end of the pact brings the creatures back", () => {
    const pact = cast(cast(cast(until(fight(), 0), "Pacte Bestial", A), "Crocoléreux", by(1)), "Ventritofu", by(1));
    expect(why(pact, "Crocoléreux", by(1))).toBe("cooldown");
    const ended = cast(until(until(pact, 0), 0), "Pacte Bestial", A);
    expect(has(ended, 0, "bestial")).toBe(false);
    expect([of(ended, 0).atk.finalPct ?? 0, of(ended, 0).full.ap]).toEqual([0, 60]);
    expect(why(ended, "Crocoléreux", by(1))).toBeNull();
    // By itself too, after three turns.
    const alone = until(until(until(cast(until(fight(), 0), "Pacte Bestial", A), 0), 0), 0);
    expect(has(alone, 0, "bestial")).toBe(false);
  });
  it("Communion Animale shares the damage with a creature, or between them all", () => {
    const d = cast(fight([A, by(5)], IOP), "Tofu", by(0, 1));
    const both = cast(d, "Communion Animale", by(0, 1));
    const hit = play({ ...both, playing: 1 }, "Tempête de Puissance", A, heroId(1));
    expect([lost(hit.duel, 0), 2000 - mate(hit.duel, "Tofu")!.hp]).toEqual([14, 14]);
    expect(hit.event.hurt.map((h) => h.n)).toEqual([14, 14]);
    const three = cast(cast(cast(fight([A, by(5)], IOP), "Tofu", by(0, 1)), "Bouftou", by(1)), "Communion Animale", A);
    // The Bouftou resists a little: 27.
    const spread = cast({ ...three, playing: 1 }, "Tempête de Puissance", by(1), heroId(1));
    expect([lost(spread, 0), 2000 - mate(spread, "Tofu")!.hp, 2000 - mate(spread, "Bouftou")!.hp]).toEqual([0, 13, 13]);
  });
  it("Martinet makes each creature strike, half as strong", () => {
    let d = cast(cast(fight([A, by(4)]), "Dragonnet", by(1, 1)), "Crapipou", by(1, -1));
    d = until(d, 0);
    d = walkIn(d, mate(d, "Dragonnet")!.n, by(4, 2))!.duel;
    const r = play(d, "Martinet", by(4));
    const others = r.event.notes.filter((n) => n.kind === "hurt" && n.id === heroId(1));
    expect(others.map((n) => n.spell).sort()).toEqual([31164, 31169]);
    // 25-28 halved; then 23-26 halved too, by a Crapipou to which the breath of the Dragonnet just gave 125 Power.
    expect(others.map((n) => n.n)).toEqual([13, 27]);
    // Their own turn is still whole.
    expect(mate(r.duel, "Dragonnet")!.spent.ap).toBe(0);
    expect(why(r.duel, "Souffle du Dragon", of(r.duel, 1).at, mate(r.duel, "Dragonnet")!.n)).not.toBe("turn");
    expect(unitOf(r.duel, mate(r.duel, "Dragonnet")!.n)!.atk.finalPct ?? 0).toBe(0);
  });
  it("Laisse Spirituelle makes a creature follow", () => {
    let d = until(cast(fight([A, by(9)]), "Bouftou", by(1)), 0);
    d = walkIn(d, mate(d, "Bouftou")!.n, by(4))!.duel;
    const tied = cast(d, "Laisse Spirituelle", by(4));
    expect(dist(mate(tied, "Bouftou")!.at, A)).toBe(1);
    const gone = walkIn(tied, 0, by(0, 4))!.duel;
    expect(dist(mate(gone, "Bouftou")!.at, by(0, 4))).toBe(1);
    // For this turn alone.
    const later = walkIn(until(gone, 0), 0, by(0, 1))!.duel;
    expect(mate(later, "Bouftou")!.at).toEqual(mate(gone, "Bouftou")!.at);
  });
  it("Relais Spirituel swaps two creatures once the first is marked", () => {
    const d = cast(cast(fight(), "Tofu", by(2)), "Bouftou", by(0, 2));
    const one = cast(d, "Relais Spirituel", by(2));
    expect([of(one, 0).at, mate(one, "Tofu")!.at]).toEqual([by(2), A]);
    const two = cast(one, "Relais Spirituel", by(0, 2));
    expect([of(two, 0).at, mate(two, "Tofu")!.at, mate(two, "Bouftou")!.at]).toEqual([by(2), by(0, 2), A]);
    const back = cast(until(two, 0), "Relais Spirituel", by(2));
    expect([of(back, 0).at, mate(back, "Bouftou")!.at]).toEqual([A, by(2)]);
    expect(back.active.some((a) => a.stat === "relay")).toBe(false);
  });
  it("Aéropique pushes those around only when it aims at a creature", () => {
    const d = cast(fight([A, by(5), by(5, 1)]), "Aéropique", by(5));
    expect(of(d, 2).at).toEqual(by(5, 1));
    const beast = cast(fight([A, by(2, 1)]), "Bouftou", by(2));
    expect(of(cast(beast, "Aéropique", by(2)), 1).at).toEqual(by(2, 4));
  });
  it("has one Gobgob at a time, back two turns after its end", () => {
    const d = until(until(until(cast(fight(), "Esprit Glouton", by(1)), 0), 0), 0);
    expect(why(d, "Esprit Glouton", by(0, 1))).toBe("gob");
    const n = mate(d, "Gobgob Glouton")!.n;
    const dead = castIn({ ...d, players: d.players.map((t) => ({ ...t, mates: t.mates.map((m) => (m.n === n ? { ...m, hp: 1 } : m)) })), playing: 1 }, heroId(1), unitOf(d, heroId(1))!.spells.find((s) => s.name[0] === "Flèche Glacée")!, by(1), () => 0.5).duel;
    expect(mate(dead, "Gobgob Glouton")).toBeUndefined();
    const next = until(dead, 0);
    expect(why(next, "Esprit Glouton", by(0, 1))).toBe("cooldown");
    expect(why(until(next, 0), "Esprit Glouton", by(0, 1))).toBeNull();
  });
  it("Gobgobage strikes with the life left, or the life lost, and eats creatures", () => {
    let d = until(cast(cast(fight([A, by(3)]), "Esprit Glouton", by(1)), "Tofu", by(1, 1)), 0);
    const n = mate(d, "Gobgob Glouton")!.n;
    const low = (hp: number) => ({ ...d, players: d.players.map((t) => ({ ...t, mates: t.mates.map((m) => (m.n === n ? { ...m, hp } : m)) })) });
    expect(lost(cast(d, "Gobgobage", by(3), n), 1)).toBe(750);
    expect(lost(cast(low(1600), "Gobgobage", by(3), n), 1)).toBe(400);
    expect(lost(cast(low(1000), "Gobgobage", by(3), n), 1)).toBe(500);
    d = cast(d, "Gobgobage", by(1, 1), n);
    const g = unitOf(d, n)!;
    expect([mate(d, "Tofu"), g.max, g.hp, g.full.mp - 1]).toEqual([undefined, 4500, 4500, 5]);
    expect(g.mp).toBe(5);
    expect(lost(d, 0)).toBe(0);
  });
  it("Gobédience takes the blows of a friend", () => {
    const d = cast(fight([A, by(5)], IOP), "Esprit Glouton", by(0, 1));
    const n = mate(d, "Gobgob Glouton")!.n;
    const kept = cast(d, "Gobédience", A, n);
    const hit = cast({ ...kept, playing: 1 }, "Tempête de Puissance", A, heroId(1));
    expect([lost(hit, 0), 3000 - mate(hit, "Gobgob Glouton")!.hp]).toEqual([0, 29]);
    const free = until(hit, 0);
    expect(lost(cast({ ...free, playing: 1 }, "Tempête de Puissance", A, heroId(1)), 0)).toBeGreaterThan(0);
  });
  it("Goberration leaves illusions that the first blow ends", () => {
    const d = cast(fight([A, by(9)], IOP), "Esprit Glouton", by(1));
    const n = mate(d, "Gobgob Glouton")!.n;
    const gone = cast(d, "Goberration", by(1, 2), n);
    expect(unitOf(gone, n)!.at).toEqual(by(1, 2));
    expect([unitOf(gone, n)!.ap, unitOf(gone, n)!.mp]).toEqual([0, 0]);
    const ghosts = gone.players[0].mates.filter((m) => m.creature.illusion);
    expect(ghosts.map((m) => key(m.at)).sort()).toEqual([by(1, -2), by(3), by(-1)].map(key).sort());
    expect(unitOf(gone, ghosts[0].n)!.ap).toBe(0);
    const target = ghosts.find((m) => key(m.at) === key(by(3)))!;
    const hit = cast(until(gone, 1), "Tempête de Puissance", target.at, heroId(1));
    expect(unitAt(hit, target.at)).toBeUndefined();
    expect(until(gone, 0).players[0].mates.map((m) => m.n)).toEqual([n]);
  });
  it("Gobmutation makes the Gobgob a copy of a creature", () => {
    const sly = cast(until(cast(fight([A, by(5)], CRA, [], 6), "Dragonnet", by(0, 1)), 0), "Esprit Facétieux", by(1));
    const n = mate(sly, "Gobgob Facétieux")!.n;
    expect(why(sly, "Gobmutation", A, n)).not.toBeNull();
    const two = cast(sly, "Gobmutation", by(0, 1), n);
    expect(two.players[0].mates.map((m) => [m.creature.name[0], key(m.at)]).sort()).toEqual([["Dragonnet", key(by(0, 1))], ["Dragonnet", key(by(1))]].sort());
    expect(why(two, "Esprit Facétieux", by(2))).toBe("cooldown");
  });
  it("Renaissance heals the Sulfénix a turn later and brings it back", () => {
    let d = until(cast(fight([A, by(9)]), "Sulfénix", by(1)), 0);
    const n = mate(d, "Sulfénix")!.n;
    d = cast(d, "Renaissance", by(1), n);
    d = walkIn(d, n, by(1, 3))!.duel;
    d = { ...d, players: d.players.map((t) => ({ ...t, mates: t.mates.map((m) => ({ ...m, hp: 500 })) })) };
    const next = until(d, 0);
    expect(mate(next, "Sulfénix")!.at).toEqual(by(1));
    expect(mate(next, "Sulfénix")!.hp).toBeGreaterThanOrEqual(524);
    expect(until(next, 0).players[0].mates[0].hp).toBe(mate(next, "Sulfénix")!.hp);
    // Whoever stands there trades places with it.
    const met = until(walkIn(d, 0, by(1))!.duel, 0);
    expect([mate(met, "Sulfénix")!.at, of(met, 0).at]).toEqual([by(1), by(1, 3)]);
  });
});
