// Combat simulator: an estimate of a TFT fight on the hexagonal board, from the champions' base stats, stars and items.
// Units walk toward the nearest enemy and hit it once in range (range in hexes); mana fills with each attack and the ability
// is one hit worth three times the attack damage, boosted by ability power. Traits, projectiles, crit and dodge are left out.

import { hexDistance, neighbors, type Cell, type Side } from "./board";

export type ItemBonus = { AD?: number; AP?: number; AS?: number; Armor?: number; MagicResist?: number; Health?: number };
export type SimUnit = {
  id: string;
  name: string;
  icon: string;
  ability: string | null;
  side: Side;
  row: number;
  col: number;
  star: number;
  hp: number;
  armor: number;
  mr: number;
  ad: number;
  ap: number;
  as: number;
  range: number;
  mana: number;
  startMana: number;
};
export type SimEvent = { t: number; kind: "cast" | "death"; unit: number };
export type SimFrame = { t: number; hp: number[]; mana: number[]; pos: Cell[] };
export type SimResult = { frames: SimFrame[]; events: SimEvent[]; winner: Side | "draw"; survivors: number; seconds: number };

export const FRAME = 0.2;
const TICK = 0.1;
const MAX_SECONDS = 60;
const MOVE_EVERY = 0.5;
const MANA_PER_ATTACK = 10;
const reduce = (dmg: number, resist: number) => (dmg * 100) / (100 + Math.max(0, resist));
const same = (a: Cell, b: Cell) => a.row === b.row && a.col === b.col;

export function simulate(units: SimUnit[]): SimResult {
  const pos: Cell[] = units.map((u) => ({ row: u.row, col: u.col }));
  const hp = units.map((u) => u.hp);
  const mana = units.map((u) => u.startMana);
  const nextAttack = units.map(() => 0.4);
  const nextMove = units.map(() => 0);
  const events: SimEvent[] = [];
  const snapshot = (t: number): SimFrame => ({ t, hp: hp.map((x) => Math.round(x)), mana: [...mana], pos: pos.map((p) => ({ ...p })) });
  const frames: SimFrame[] = [snapshot(0)];
  const alive = (i: number) => hp[i] > 0;
  const living = (side: Side) => units.filter((u, i) => u.side === side && alive(i)).length;
  const nearest = (i: number) => {
    let best = -1;
    let bd = Infinity;
    units.forEach((u, j) => {
      if (u.side === units[i].side || !alive(j)) return;
      const d = hexDistance(pos[i], pos[j]);
      if (d < bd) {
        bd = d;
        best = j;
      }
    });
    return best;
  };

  let t = 0;
  while (t < MAX_SECONDS && living("a") > 0 && living("b") > 0) {
    t = Math.round((t + TICK) * 10) / 10;
    const damage = new Array<number>(units.length).fill(0);
    units.forEach((u, i) => {
      if (!alive(i)) return;
      const j = nearest(i);
      if (j < 0) return;
      const dist = hexDistance(pos[i], pos[j]);
      if (dist <= u.range) {
        if (nextAttack[i] > t) return;
        const cast = u.mana > 0 && mana[i] >= u.mana;
        if (cast) {
          damage[j] += reduce(u.ad * 3 * (1 + u.ap / 100), units[j].mr);
          mana[i] = 0;
          nextAttack[i] = t + 0.6;
          events.push({ t, kind: "cast", unit: i });
        } else {
          damage[j] += reduce(u.ad, units[j].armor);
          mana[i] += MANA_PER_ATTACK;
          nextAttack[i] = t + 1 / Math.max(u.as, 0.1);
        }
      } else if (nextMove[i] <= t) {
        const taken = (c: Cell) => pos.some((p, k) => k !== i && alive(k) && same(p, c));
        const step = neighbors(pos[i])
          .filter((c) => !taken(c))
          .map((c) => ({ c, d: hexDistance(c, pos[j]) }))
          .filter((x) => x.d < dist)
          .sort((x, y) => x.d - y.d)[0];
        if (step) {
          pos[i] = step.c;
          nextMove[i] = t + MOVE_EVERY;
        }
      }
    });
    units.forEach((_, i) => {
      if (damage[i] <= 0 || !alive(i)) return;
      hp[i] = Math.max(0, hp[i] - damage[i]);
      if (hp[i] === 0) events.push({ t, kind: "death", unit: i });
    });
    if (Math.round(t * 10) % Math.round(FRAME * 10) === 0) frames.push(snapshot(t));
  }
  if (frames[frames.length - 1].t !== t) frames.push(snapshot(t));
  const a = living("a");
  const b = living("b");
  return { frames, events, winner: a > 0 && b === 0 ? "a" : b > 0 && a === 0 ? "b" : "draw", survivors: Math.max(a, b), seconds: t };
}

type Stats = { hp?: number; mana?: number; initialMana?: number; armor?: number; magicResist?: number; damage?: number; attackSpeed?: number; range?: number };

/** Each star level multiplies health by 1.8 and attack damage by 1.5. Items add to the stats. Missing stats become a plain 1-cost body. */
export function toSimUnit(
  c: { id: string; name: string; icon: string; ability: string | null; stats: Stats | null },
  opts: { side: Side; row: number; col: number; star?: number; bonus?: ItemBonus },
): SimUnit {
  const s = c.stats ?? {};
  const star = opts.star ?? 1;
  const b = opts.bonus ?? {};
  return {
    id: c.id,
    name: c.name,
    icon: c.icon,
    ability: c.ability,
    side: opts.side,
    row: opts.row,
    col: opts.col,
    star,
    hp: Math.round((s.hp ?? 500) * 1.8 ** (star - 1) + (b.Health ?? 0)),
    armor: (s.armor ?? 20) + (b.Armor ?? 0),
    mr: (s.magicResist ?? 20) + (b.MagicResist ?? 0),
    ad: (s.damage ?? 50) * 1.5 ** (star - 1) * (1 + (b.AD ?? 0)),
    ap: b.AP ?? 0,
    as: (s.attackSpeed ?? 0.7) * (1 + (b.AS ?? 0) / 100),
    range: s.range ?? 1,
    mana: s.mana ?? 0,
    startMana: s.initialMana ?? 0,
  };
}

/** Sum of the bonuses of several items. */
export function sumBonus(list: (ItemBonus | undefined)[]): ItemBonus {
  const out: ItemBonus = {};
  for (const b of list) for (const [k, v] of Object.entries(b ?? {})) out[k as keyof ItemBonus] = (out[k as keyof ItemBonus] ?? 0) + (v as number);
  return out;
}
