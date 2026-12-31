import type { Buff } from "../spell-damage";
import { bonusOf, boosted, total, type Active } from "./bonus";
import { pushHit, spellHit, type Attacker, type Target } from "./damage";
import { dist, inZone, key, reach, same, TRAINING, walk, type Cell } from "./grid";
import { climbs } from "./iop";
import { covers, play, type Moved, type Places } from "./moves";
import { forSelf, gets, headsIn, isUsable, limitOf, type Cast, type SimSpell } from "./spells";

/**
 * The best turn: which spells to cast, in which order, for the most damage on the dummy with the AP of the turn.
 * It looks at many orders without trying them all, so the answer is a very good turn, not a proven best one.
 * Not looked at: traps, summons, and spells aimed anywhere else than at the dummy or the caster.
 */
export type Base = { atk: Attacker; ap: number; range: number; crit: number };
export type State = { places: Places; active: Active[]; spent: number; turn: number; casts: Cast[]; /** Share of its MP the caster has left (all of them unless said). */ share?: number };
export type Step = { spell: SimSpell; aim: Cell; /** Average damage, critical hits included. */ damage: number };
export type Best = { from: Cell; mp: number; steps: Step[]; damage: number; ap: number };

/** The bonuses a cast gives, by who has them. `inside`: is this cell in the zone? */
export function bonusesOf(s: SimSpell, who: number, side: { n: number; at: Cell }[], dummy: Cell, inside: (b: Buff, c: Cell) => boolean): Active[] {
  return [...s.buffs, ...s.gifts].flatMap((b, n) => (b.on === "target" && !inside(b, dummy) ? []
    : gets(s, b, who, side.filter((x) => inside(b, x.at)).map((x) => x.n)).map((to): Active => ({
      who: to, stat: b.stat, value: b.stat === "crit" ? Math.min(100, b.min) : b.min, turns: b.duration, wait: b.delay, spell: s.id, n,
      ...(b.spell ? { of: b.spell } : {}), ...(b.on === "target" && s.once ? { once: true } : {}),
    }))));
}
/** The same bonus again is added up to the stack the game allows, otherwise renewed. */
export function stack<A extends Active>(active: A[], gave: A[], s: Pick<SimSpell, "id" | "maxStack">): A[] {
  if (!gave.length) return active;
  const next = [...active];
  for (const b of gave) {
    const twins = next.filter((a) => a.spell === s.id && a.n === b.n && a.who === b.who);
    if (s.maxStack !== null && twins.length >= s.maxStack) next.splice(next.indexOf(twins[0]), 1);
    next.push(b);
  }
  // Cast again, all its steps start over.
  if (climbs(s.id)) return next.map((a) => { const b = a.spell === s.id && gave.find((g) => g.who === a.who && g.n === a.n); return b ? { ...a, turns: b.turns } : a; });
  return next;
}

/** Bonuses that change the damage of the turn. */
const USEFUL = new Set(["ap", "dmg", "power", "str", "agi", "cha", "int", "crit", "critDmg", "pushDmg", "finalDmg", "meleeDmg", "rangedDmg", "spellDmg", "weaponPower", "base", "taken"]);
const helps = (s: SimSpell) => s.buffs.some((b) => USEFUL.has(b.stat) && b.min > 0 && b.delay === 0);
const WIDTH = 40;
const activeKey = (l: Active[]) => l.map((a) => `${a.who}.${a.spell}.${a.n}.${a.turns}`).sort().join();
const placeKey = (p: Places) => `${key(p.me)}|${key(p.dummy)}|${p.carried}|${p.meBefore ? key(p.meBefore) : ""}|${p.dummyBefore ? key(p.dummyBefore) : ""}|${p.traps?.length ?? 0}|${(p.allies ?? []).map((a) => key(a.at)).join()}`;

type Node = { state: State; damage: number; steps: Step[] };
type Outcome = { damage: number; places: Places; active: Active[] };

export function solver(spells: SimSpell[], base: Base, target: Target, level: number) {
  const pool = spells.filter((s) => isUsable(s) && s.level <= level && !s.trap && s.status !== "summon" && !s.needs && (s.hits.length || helps(s) || s.moves.some((m) => m.kind === "push")) && !s.moves.some((m) => m.kind === "carry" || m.kind === "throw" || (m.kind === "jump" && m.shape !== 108)));
  const memo = new Map<string, Outcome | null>();

  /** What a cast does from here, limits aside; null when it cannot reach. */
  const outcome = (s: SimSpell, { places, active, share }: State, k: string): Outcome | null => {
    const id = `${s.id}#${k}#${share ?? 1}`;
    const known = memo.get(id);
    if (known !== undefined) return known;
    const { me, dummy } = places;
    const mine = bonusOf(active, 0);
    const aim = forSelf(s) ? me : dummy;
    const screens = new Set([...places.walls, ...(places.allies ?? []).map((a) => key(a.at)), key(dummy)]);
    const max = Math.max(s.range.min, s.range.max + (s.rangeBoost ? base.range + total(mine, "range") : 0) + total(mine, "reach", s.id));
    let out: Outcome | null = null;
    if (!places.carried && (same(aim, me) || reach({ ...s.range, max }, me, aim, screens) === "ok")) {
      const atk = boosted(base.atk, mine);
      const on = { ...target, taken: total(active, "taken") };
      const first: Moved = play(s.moves.filter((m) => m.before), places, aim);
      const end = play(s.moves, places, aim);
      const crit = Math.max(0, Math.min(100, s.critChance + base.crit + total(mine, "crit"))) / 100;
      const by = { melee: dist(first.me, first.dummy) <= 1, weapon: !!s.weapon, away: dist(aim, dummy), base: total(mine, "base", s.id) + headsIn(s, me, aim, [dummy], [me, ...(places.allies ?? []).map((a) => a.at)]), mp: share };
      const inHit = (h: { shape: number; p1: number; p2: number }) => inZone(h.shape, h.p1, h.p2, me, aim, dummy);
      const normal = spellHit(s.hits.filter(inHit), s.status === "random", atk, on, by);
      const hard = spellHit(s.crit.filter(inHit), s.status === "random", atk, on, { ...by, crit: true });
      const damage = (normal ? normal.avg * (hard ? 1 - crit : 1) + (hard ? hard.avg * crit : 0) : 0) + pushHit(end.crash, atk, on);
      const gave = bonusesOf(s, 0, [{ n: 0, at: me }, ...(places.allies ?? [])], dummy, (b, c) => !b.zone || inZone(b.zone.shape, b.zone.p1, b.zone.p2, me, aim, c));
      out = { damage, places: end, active: stack(active.filter((a) => !(a.once && normal)), gave, s) };
    }
    memo.set(id, out);
    return out;
  };

  /** Every cast allowed from a state. A spell and its variant are never both in the bar. */
  const casts = (n: Node) => {
    const { state } = n;
    const k = `${placeKey(state.places)}#${activeKey(state.active)}`;
    const ap = base.ap + total(bonusOf(state.active, 0), "ap") - state.spent;
    return pool.flatMap((s) => {
      if (state.casts.some((c) => { const o = spells.find((x) => x.id === c.spell); return o && o.id !== s.id && (o.variantOf === s.id || s.variantOf === o.id || (o.lineage && s.lineage)); })) return [];
      if (limitOf(s, { ap, turn: state.turn, casts: state.casts, onTarget: !forSelf(s) })) return [];
      const o = outcome(s, state, k);
      return o ? [{ s, o, ap }] : [];
    });
  };

  const after = (n: Node, s: SimSpell, o: Outcome): Node => ({
    state: { ...n.state, places: o.places, active: o.active, spent: n.state.spent + s.ap, casts: [...n.state.casts, { spell: s.id, turn: n.state.turn, onTarget: !forSelf(s) }] },
    damage: n.damage + o.damage, steps: [...n.steps, { spell: s, aim: forSelf(s) ? n.state.places.me : n.state.places.dummy, damage: o.damage }],
  });

  const best = (start: State): Omit<Best, "from" | "mp"> => {
    let top: Node = { state: start, damage: 0, steps: [] };
    let beam: Node[] = [top];
    for (let depth = 0; depth < 14 && beam.length; depth++) {
      const next = new Map<string, Node & { hope: number }>();
      for (const n of beam) for (const { s, o } of casts(n)) {
        const child = { ...after(n, s, o), hope: 0 };
        const { state } = child;
        if (child.damage > top.damage || (child.damage === top.damage && child.damage > 0 && state.spent < top.state.spent)) top = child;
        const id = `${state.casts.map((c) => c.spell).sort().join()}#${placeKey(state.places)}#${activeKey(state.active)}`;
        const twin = next.get(id);
        if (!twin || twin.damage < child.damage) next.set(id, child);
      }
      const list = [...next.values()];
      // What is left to hope for: the AP left, at the rate of the best hit from there.
      for (const c of list) {
        const open = casts(c);
        c.hope = c.damage + (open[0]?.ap ?? 0) * Math.max(0, ...open.map((x) => x.o.damage / Math.max(1, x.s.ap)));
      }
      beam = list.sort((a, b) => b.hope - a.hope).slice(0, WIDTH);
    }
    // A last bonus that nothing follows is of no use.
    let steps = top.steps;
    while (steps.length && steps[steps.length - 1].damage === 0) steps = steps.slice(0, -1);
    return { steps, damage: Math.round(top.damage), ap: steps.reduce((n, x) => n + x.spell.ap, 0) };
  };

  /** Cells worth starting from: one for each set of spells that reaches the dummy, the closest to walk to. */
  const spots = (start: State, mp: number): { at: Cell; mp: number }[] => {
    const { places } = start;
    const field = places.field ?? TRAINING;
    const busy = new Set([...places.walls, key(places.dummy), ...(places.allies ?? []).map((a) => key(a.at)), ...field.cells.filter((c) => (places.traps ?? []).some((t) => covers(t, c))).map(key)]);
    const seen = new Map<string, { at: Cell; mp: number }>();
    for (const c of field.cells) {
      const n = same(c, places.me) ? 0 : walk(places.me, c, busy, mp, field);
      if (n === null) continue;
      const st = { ...start, places: { ...places, me: c } };
      const k = `${placeKey(st.places)}#${activeKey(st.active)}`;
      const sign = pool.map((s) => { const o = outcome(s, st, k); return o ? Math.round(o.damage) : "-"; }).join();
      const old = seen.get(sign);
      if (!old || n < old.mp) seen.set(sign, { at: c, mp: n });
    }
    return [...seen.values()];
  };

  return {
    /** The damage of these casts in this order, or null when one of them is refused. */
    ordered: (start: State, order: SimSpell[]): number | null => {
      let n: Node = { state: start, damage: 0, steps: [] };
      for (const s of order) {
        const c = casts(n).find((x) => x.s.id === s.id);
        if (!c) return null;
        n = after(n, c.s, c.o);
      }
      return n.damage;
    },
    /** The best turn from where the caster stands. */
    here: (start: State): Best => ({ from: start.places.me, mp: 0, ...best(start) }),
    /** The best turn after a walk of `mp` cells at most: a longer walk only when it deals more. */
    walking: (start: State, mp: number): Best =>
      spots(start, mp).map((p) => ({ from: p.at, mp: p.mp, ...best({ ...start, share: p.mp && mp > 0 ? (start.share ?? 1) * (1 - p.mp / mp) : start.share, places: { ...start.places, me: p.at, ...(p.mp ? { meBefore: start.places.me } : {}) } }) }))
        .reduce((a, b) => (b.damage > a.damage || (b.damage === a.damage && b.mp < a.mp) ? b : a)),
  };
}
