import { describe, expect, it } from "vitest";
import type { Attacker } from "./damage";
import { heroId, refusalIn, unitOf } from "./duel";
import { bellsOf } from "./duel-bells";
import { lanceIn } from "./duel-lance";
import { at, dist, key, TRAINING, type Cell } from "./grid";
import { NO_AID, type Sheet } from "./sheet";
import { spellsOf } from "./spells";
import { bestIn, castOn, DUMMY, duelOf, lifeAt, openingOf, putOn, roundOn, walkOn, type Training } from "./training";

const five = (n: number) => ({ neutral: n, earth: n, fire: n, water: n, air: n });
const atk: Attacker = { chars: five(0), power: 0, damage: 0, elementDamage: five(0), critDamage: 0, spellPct: 0, weaponPct: 0, meleePct: 0, rangedPct: 0, pushDamage: 0, level: 200 };
const sheet: Sheet = { ap: 12, mp: 6, range: 0, crit: 0, summons: 1, life: 4000, init: 100, atk, res: { pct: five(0), flat: five(0), push: 0, crit: 0, melee: 0, ranged: 0 }, aid: NO_AID };
const A = at(2, 10);
const by = (dx: number, dy = 0): Cell => ({ x: A.x + dx, y: A.y + dy });
const start = (cls: number, dummy = by(1), more: Partial<Training> = {}): Training => ({
  cls: String(cls), sheet, spells: spellsOf(cls), field: TRAINING, walls: new Set(), me: A, dummy, trail: { meBefore: null, dummyBefore: null, carried: false }, turn: 6, spent: { ap: 0, mp: 0 },
  active: [], traps: [], allies: [], casts: [], res: { pct: five(0), flat: five(0), push: 0 }, grounds: [], later: [], ...more,
});
const spell = (t: Training, name: string) => t.spells.find((s) => s.name[0] === name)!;
const go = (t: Training, name: string, aim: Cell) => { expect(refusalIn(duelOf(t), 0, spell(t, name), aim)).toBeNull(); return castOn(t, 0, spell(t, name), aim); };
const next = (r: { after: Partial<Training> }, t: Training): Training => ({ ...t, ...r.after });

describe("the training with the rules of the fight", () => {
  it("lays the Lance, and finds it again at the next cast", () => {
    const t = start(20, by(5));
    const down = next(go(t, "Épilogue", by(3)), t);
    expect(down.allies).toHaveLength(1);
    expect(key(lanceIn(duelOf(down), 0)!.at)).toBe(key(by(3)));
    expect(down.spent.ap).toBe(1);
    const back = next(go({ ...down, casts: [] }, "Épilogue", by(3)), down);
    expect(back.allies).toEqual([]);
  });
  it("gives the damage from the least to the most", () => {
    const r = go(start(20), "Estoc Brûlant", by(1));
    expect(r.range).toMatchObject({ min: 28, max: 32 });
    expect(key(r.after.dummy!)).toBe(key(by(4)));
  });
  it("takes off what the dummy keeps out of a blow beside it, and nothing of the others", () => {
    const res = { pct: five(0), flat: five(0), push: 0 };
    const near = go(start(20), "Estoc Brûlant", by(1)).range!;
    const kept = go(start(20, by(1), { res: { ...res, melee: 50 } }), "Estoc Brûlant", by(1)).range!;
    expect([kept.min, kept.max]).toEqual([Math.floor(near.min / 2), Math.floor(near.max / 2)]);
    expect(go(start(20, by(1), { res: { ...res, ranged: 50 } }), "Estoc Brûlant", by(1)).range).toEqual(near);
  });
  it("keeps what the dummy has, and what is under its feet", () => {
    const t = start(20);
    const r = next(go(t, "Crépuscule", by(1)), t);
    expect(r.active).toContainEqual(expect.objectContaining({ who: heroId(1), stat: "erosion" }));
    const weak = next(go(start(20), "Fer Rouge", by(1)), start(20));
    expect(unitOf(duelOf(weak), -1)!.res.taken ?? 0).toBeGreaterThanOrEqual(0);
  });
  it("tells what an Éclipse does at the next turn, and comes back sooner on one's own cell", () => {
    const t = start(20, by(3));
    const r = next(go(t, "Éclipse", by(3)), t);
    expect(r.later).toHaveLength(1);
    const end = roundOn(r);
    expect(end.struck).toContainEqual(expect.objectContaining({ spell: 23834 }));
    expect(end.after).toMatchObject({ turn: 7, spent: { ap: 0, mp: 0 }, later: [] });
    const own = next(go(t, "Éclipse", A), t);
    expect(roundOn({ ...own, casts: [{ n: 1, spell: 23834, turn: 6, onTarget: false, by: 0 }] }).sooner).toEqual([{ n: 1, turn: 4 }]);
  });
  it("keeps the marks of the Iop from one turn to the next", () => {
    const t = start(8);
    const r = next(go(t, "Épée du Jugement", by(1)), t);
    expect(unitOf(duelOf(r), 0)!.shield).toBe(200);
    const again = next(go(next(roundOn(r), r), "Épée du Jugement", by(1)), r);
    expect(unitOf(duelOf(again), 0)!.shield).toBe(400);
    const hit = go(next(go(start(8), "Massacre", by(1)), start(8)), "Pugilat", by(1));
    expect(hit.after.active).toContainEqual(expect.objectContaining({ who: heroId(1), stat: "massacre" }));
  });
  it("plays the spells of the Féca that no line tells", () => {
    const t = start(1, by(2));
    const lit = next(go(t, "Refuge", A), t);
    const r = go(lit, "Mise en Garde", A);
    expect(r.struck.reduce((n, x) => n + x.n, 0)).toBeGreaterThan(80);
    const aegis = go(t, "Égide", by(1, 1));
    expect([aegis.after.allies.length, aegis.after.grounds.length]).toEqual([1, 1]);
    // The Lantern is a friend: Renfort lands beside it, Excursion swaps with it.
    const lamp = next(go(t, "Vallée", by(0, 4)), t);
    expect(key(go(lamp, "Renfort", by(0, 4)).self)).toBe(key(by(0, 3)));
    expect(key(go(lamp, "Excursion", by(0, 4)).self)).toBe(key(by(0, 4)));
    expect(go(t, "Barrière", by(2)).after.active).toContainEqual(expect.objectContaining({ who: heroId(1), stat: "barrier" }));
  });
  it("lets a poison work on the dummy", () => {
    const t = start(4);
    const s = t.spells.find((x) => x.extras.some((e) => e.kind.startsWith("d.") && e.when === "start" && e.to & 16) && refusalIn(duelOf(t), 0, x, by(1)) === null);
    if (!s) throw new Error("no poison");
    const r = next(castOn(t, 0, s, by(1)), t);
    expect(roundOn(r).struck.length).toBeGreaterThan(0);
  });
  it("finds a good turn for a Forgelance, Lance included", () => {
    const t = start(20, by(4));
    const b = bestIn(t, true, 400)!;
    expect(b.ap).toBeGreaterThan(6);
    expect(b.damage).toBeGreaterThan(90);
    // Every step can be played as told.
    let now: Training = b.mp ? { ...t, me: b.from, spent: { ap: 0, mp: b.mp } } : t;
    for (const x of b.steps) { expect(refusalIn(duelOf(now), 0, x.spell, x.aim)).toBeNull(); const r = castOn(now, 0, x.spell, x.aim); now = { ...now, ...r.after, casts: [...now.casts, { n: now.casts.length + 1, spell: x.spell.id, turn: 6, onTarget: key(x.aim) === key(now.dummy), by: 0 }] }; }
  });
  it("casts every spell of the Forgelance on the dummy, from the hand or from the ground, and each does something", () => {
    const idle: string[] = [];
    for (const s of spellsOf(20).filter((x) => !x.common)) {
      const inHand = start(20, by(3));
      const beside = start(20, by(1));
      const down = next(go(inHand, "Épilogue", by(2)), inHand);
      const places = [inHand, beside, { ...down, casts: [], spent: { ap: 0, mp: 0 } }];
      const does = places.some((t) => t.field.cells.some((c) => {
        if (refusalIn(duelOf(t), 0, s, c) !== null) return false;
        const { event, after, gave } = castOn(t, 0, s, c);
        return event.hurt.length > 0 || gave.length > 0 || event.notes.length > 0 || event.moved || event.born.length > 0 || after.grounds!.length > 0 || after.later!.length > 0;
      }));
      if (!does) idle.push(s.name[0]);
    }
    expect(idle).toEqual([]);
  });
});

describe("the training of a Sacrieur", () => {
  const sac = (more: Partial<Training> = {}) => ({ ...start(11, by(1), more), cls: "sacrieur" });
  it("starts whole, and keeps the life it gives up from a cast to the next", () => {
    const t = sac();
    expect(unitOf(duelOf(t), 0)).toMatchObject({ hp: 4000, max: 4000, pain: 0 });
    const once = next(go(t, "Entaille", by(1)), t);
    expect(once.life).toEqual({ hp: 3600, max: 4000 });
    expect(unitOf(duelOf(once), 0)!.pain).toBe(1);
    expect(next(go(once, "Entaille", by(1)), once).life).toEqual({ hp: 3240, max: 4000 });
  });
  it("can be put at any life, as the blows of a fight would leave it: a part of it eroded", () => {
    const l = lifeAt(4000, 50);
    expect(l.hp / l.max).toBeCloseTo(0.5, 2);
    expect(4000 - l.max).toBeCloseTo((4000 - l.hp) * 0.1, -1);
    expect(lifeAt(4000, 100)).toEqual({ hp: 4000, max: 4000 });
    const u = unitOf(duelOf(sac({ life: l })), 0)!;
    expect([u.pain, u.eroded]).toEqual([5, 4000 - l.max]);
  });
  it("leaves the other classes half hurt, so that the heals show", () => {
    expect(unitOf(duelOf(start(20)), 0)!.hp).toBe(2000);
    expect(next(go(start(20), "Estoc Brûlant", by(1)), start(20)).life).toBeUndefined();
  });
  it("finds a best turn that gives up life when it pays", () => {
    const b = bestIn(sac({ spent: { ap: 4, mp: 0 } }), false, 400);
    expect(b.damage).toBeGreaterThan(90);
    expect(b.ap).toBeLessThanOrEqual(8);
  });
  it("follows the Osamodas: the leash, and the calls the end of the pact opens again", () => {
    const osa = start(2, by(6), { cls: "osamodas", sheet: { ...sheet, ap: 30, summons: 4 } });
    const beast = next(go(osa, "Bouftou", by(1)), osa);
    const tied = next(go(beast, "Laisse Spirituelle", by(1)), beast);
    const moved = walkOn(tied, 0, by(0, 3))!;
    expect(moved.mp).toBe(3);
    expect(dist(moved.after.allies[0].at, by(0, 3))).toBe(1);
    const pact = next(go(osa, "Pacte Bestial", A), osa);
    const given = go(pact, "Tofu", by(1));
    expect(given.after.allies).toEqual([]);
    const called = { ...next(given, pact), turn: 8, casts: [{ n: 1, spell: 31115, turn: 7, onTarget: false, by: 0 }] };
    expect(go(called, "Pacte Bestial", A).sooner).toEqual([{ n: 1, turn: expect.any(Number) }]);
  });
  it("lets the Gobgob strike the dummy and guard its master", () => {
    const osa = start(2, by(4), { cls: "osamodas", sheet: { ...sheet, ap: 30, summons: 4 } });
    const gob = next(go(osa, "Esprit Glouton", by(1)), osa);
    const n = gob.allies[0].n;
    const own = (name: string) => unitOf(duelOf(gob), n)!.spells.find((s) => s.name[0] === name)!;
    expect(refusalIn(duelOf(gob), n, own("Gobgobage"), by(4))).toBeNull();
    expect(castOn(gob, n, own("Gobgobage"), by(4)).range!.avg).toBe(Math.floor(787 / 4));
    expect(castOn(gob, n, own("Gobédience"), A).gave).toContainEqual(expect.objectContaining({ who: 0, stat: "guarded", value: n }));
  });
});

describe("the training with the classes played line by line", () => {
  const opened = (cls: number, dummy = by(1), more: Partial<Training> = {}) => { const t = start(cls, dummy, { turn: 1, ...more }); return { ...t, ...openingOf(t) }; };
  it("starts with what the class starts with, once", () => {
    const t = opened(21, by(1), { cls: "bellaphone" });
    const bells = (x: Training) => bellsOf(duelOf(x)).length;
    expect(bells(t)).toBe(1);
    expect(duelOf(t).active).toHaveLength(t.active.length);
    expect(bells({ ...t, ...roundOn(t).after })).toBe(1);
  });
  it("keeps the portals of an Eliotrope from one play to the next", () => {
    const t = opened(16, by(5), { cls: "eliotrope" });
    const one = next(go(t, "Portail", by(1)), t);
    expect(one.rest!.portals).toHaveLength(1);
    const two = next(go(one, "Portail", by(3)), one);
    expect(two.rest!.portals).toHaveLength(2);
    expect(key(walkOn(two, 0, by(1))!.after.me)).toBe(key(by(3)));
    expect(roundOn(two).after.rest!.portals).toHaveLength(2);
  });
  it("carries the dummy, then throws it", () => {
    const t = opened(12, by(1), { cls: "pandawa" });
    const up = next(go(t, "Karcham", by(1)), t);
    expect(key(up.dummy)).toBe(key(A));
    expect(unitOf(duelOf(up), DUMMY)!.on).toBe(0);
    expect(key(next(go(up, "Chamrak", by(3)), up).dummy)).toBe(key(by(3)));
  });
  it("gives the dummy put in an aura what the aura does", () => {
    const t = opened(21, by(8), { cls: "bellaphone" });
    expect(Object.values(putOn(t, DUMMY, by(1)).after.rest!.bells ?? {}).flat()).toContain(DUMMY);
    expect(Object.values(t.rest!.bells ?? {}).flat()).not.toContain(DUMMY);
  });
});
