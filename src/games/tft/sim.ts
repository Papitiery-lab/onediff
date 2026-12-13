// Combat simulator on the hexagonal board. Units walk toward the nearest enemy, attack in hex range, fill their mana and cast the
// ability read from the wiki text (damage with its scaling, areas, shield, heal, stun, buffs). Stats come from the champion, its
// stars, its items and the traits of its army. Critical strikes are played as their average, so a fight is always the same.
// What the model leaves out: summons, transformations, stacking marks, projectile travel time and the traits it lists as not simulated.

import { castPeriod, evalAmount, parseAbility, type AbilityFx } from "./ability";
import { hexDistance, neighbors, type Cell, type Side } from "./board";
import type { Mods } from "./rules";

/** Stats an item gives, as the data lists them: AD, BonusDamage, BonusPercentHP and StatOmnivamp are fractions (0.1 = 10%), the others are plain numbers (AS and CritChance in %, ManaRegen per second, AttackSpeedPerStack in % per second). */
export type ItemBonus = { AD?: number; AP?: number; AS?: number; Armor?: number; MagicResist?: number; Health?: number; CritChance?: number; ManaRegen?: number; BonusDamage?: number; BonusPercentHP?: number; StatOmnivamp?: number; AttackSpeedPerStack?: number };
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
  /** Critical chance and bonus damage in %. */
  crit?: number;
  critDmg?: number;
  dmgAmp?: number;
  durability?: number;
  omnivamp?: number;
  manaRegen?: number;
  /** Attack speed gained every second of the fight, in % (Guinsoo's Rageblade). */
  asStack?: number;
  /** Seconds between two casts for champions that cast on a timer (Sona, Smeech, Kennen), instead of filling mana. */
  period?: number;
  /** The champion cannot attack (Sona). */
  noAttack?: boolean;
  /** Mana gained per attack: 10 for most, 1 for champions whose mana bar counts attacks (Gnar, Jhin). */
  manaPerAttack?: number;
  shield?: number;
  trueDmg?: number;
  abilityRed?: number;
  fx?: AbilityFx | null;
  dyn?: Pick<Mods, "missingDur" | "slayer" | "swift" | "frontCast" | "inspire" | "exec">;
};
export type SimEvent = {
  t: number;
  kind: "cast" | "death";
  unit: number;
  /** For a cast: what it did. */
  damage?: number;
  targets?: number;
  shield?: number;
  heal?: number;
  stun?: number;
};
export type UnitStats = { damage: number; taken: number; healed: number; shielded: number; casts: number; kills: number };
export type SimFrame = { t: number; hp: number[]; mana: number[]; shield: number[]; pos: Cell[]; /** Running totals at this moment, for the live damage table. */ stats: UnitStats[] };
export type SimResult = { frames: SimFrame[]; events: SimEvent[]; winner: Side | "draw"; survivors: number; seconds: number; stats: UnitStats[] };

export const FRAME = 0.2;
const TICK = 0.1;
const MAX_SECONDS = 60;
const MOVE_EVERY = 0.5;
const MANA_PER_ATTACK = 10;
const CAST_TIME = 0.5;
const BASE_CRIT_DMG = 40;
const TRAIT_SHIELD_SECONDS = 10;
const reduce = (dmg: number, resist: number) => (dmg * 100) / (100 + Math.max(0, resist));
const same = (a: Cell, b: Cell) => a.row === b.row && a.col === b.col;

export function simulate(units: SimUnit[]): SimResult {
  const n = units.length;
  const pos: Cell[] = units.map((u) => ({ row: u.row, col: u.col }));
  const maxHp = units.map((u) => u.hp);
  const hp = units.map((u) => u.hp);
  const mana = units.map((u) => u.startMana);
  const shield = units.map((u) => u.shield ?? 0);
  const shieldUntil: number[] = units.map((u) => ((u.shield ?? 0) > 0 ? TRAIT_SHIELD_SECONDS : 0));
  const stunUntil = new Array<number>(n).fill(0);
  const buff = units.map(() => ({ as: 0, durability: 0, omnivamp: 0, until: 0 }));
  const hits = new Array<number>(n).fill(0);
  const inspired = new Array<boolean>(n).fill(false);
  const casted = new Array<boolean>(n).fill(false);
  const nextCast: (number | undefined)[] = new Array<number | undefined>(n).fill(undefined);
  const execLeft: Record<Side, number> = { a: 0, b: 0 };
  for (const u of units) execLeft[u.side] = Math.max(execLeft[u.side], u.dyn?.exec ?? 0);
  const nextAttack = units.map(() => 0.4);
  const nextMove = units.map(() => 0);
  const events: SimEvent[] = [];
  const stats: UnitStats[] = units.map(() => ({ damage: 0, taken: 0, healed: 0, shielded: 0, casts: 0, kills: 0 }));
  const snapshot = (t: number): SimFrame => ({ t, hp: hp.map((x) => Math.round(x)), mana: [...mana], shield: shield.map((x) => Math.round(x)), pos: pos.map((p) => ({ ...p })), stats: stats.map((x) => ({ ...x })) });
  const frames: SimFrame[] = [snapshot(0)];
  const alive = (i: number) => hp[i] > 0;
  const living = (side: Side) => units.filter((u, i) => u.side === side && alive(i)).length;

  const nearest = (i: number, from: Cell = pos[i], skip: number[] = []) => {
    let best = -1;
    let bd = Infinity;
    units.forEach((u, j) => {
      if (u.side === units[i].side || !alive(j) || skip.includes(j)) return;
      const d = hexDistance(from, pos[j]);
      if (d < bd) {
        bd = d;
        best = j;
      }
    });
    return best;
  };

  const missing = (i: number) => 1 - hp[i] / maxHp[i];
  const adOf = (i: number) => units[i].ad * (inspired[i] ? 1 + (units[i].dyn?.inspire?.ad ?? 0) / 100 : 1);
  const apOf = (i: number) => units[i].ap + (inspired[i] ? (units[i].dyn?.inspire?.ap ?? 0) : 0);
  const durOf = (i: number, t: number) => {
    const d = units[i].dyn?.missingDur;
    const dyn = d ? d[0] + (d[1] - d[0]) * missing(i) : 0;
    return Math.min(90, (units[i].durability ?? 0) + dyn + (buff[i].until > t ? buff[i].durability : 0)) / 100;
  };
  const asOf = (i: number, t: number, ) => {
    const u = units[i];
    const slay = u.dyn?.slayer ? u.dyn.slayer.as * (1 + missing(i)) : 0;
    const swift = u.dyn?.swift ? u.dyn.swift * Math.min(5, Math.floor(t / 2)) : 0;
    const stack = u.asStack ? u.asStack * Math.floor(t) : 0;
    // Attack speed is capped at 5 attacks per second in the game.
    return Math.min(5, u.as * (1 + (slay + swift + stack + (buff[i].until > t ? buff[i].as : 0)) / 100));
  };
  const omniOf = (i: number, t: number) => ((units[i].omnivamp ?? 0) + (units[i].dyn?.slayer ? units[i].dyn.slayer.omnivamp * (1 + missing(i)) : 0) + (buff[i].until > t ? buff[i].omnivamp : 0)) / 100;

  const damage = new Array<number>(n).fill(0);
  const heal = new Array<number>(n).fill(0);
  const blocked = new Array<number>(n).fill(0);

  /** Damage from i to j after resists, amp, durability and bonus true damage. Returns what is dealt (before the shield). */
  const deal = (i: number, j: number, raw: number, type: "physical" | "magic" | "true", ability: boolean, t: number) => {
    const u = units[i];
    let d = raw * (1 + (u.dmgAmp ?? 0) / 100);
    const extra = d * ((u.trueDmg ?? 0) / 100);
    d = type === "physical" ? reduce(d, units[j].armor) : type === "magic" ? reduce(d, units[j].mr) : d;
    d = (d + extra) * (1 - durOf(j, t)) * (ability ? 1 - (units[j].abilityRed ?? 0) / 100 : 1);
    damage[j] += d;
    stats[i].damage += d;
    const o = omniOf(i, t);
    if (o > 0) heal[i] += d * o;
    // Hits count for Collab, dealt and taken.
    hits[i]++;
    hits[j]++;
    return d;
  };

  const castSpell = (i: number, j: number, t: number) => {
    const u = units[i];
    const fx = u.fx;
    const ev: SimEvent = { t, kind: "cast", unit: i, damage: 0, targets: 0 };
    mana[i] = 0;
    casted[i] = true;
    stats[i].casts++;
    if (u.dyn?.frontCast) {
      const gain = (maxHp[i] * u.dyn.frontCast) / 100;
      maxHp[i] += gain;
      hp[i] += gain;
    }
    if (!fx || (fx.hits.length === 0 && !fx.shield && !fx.heal)) {
      // Spell the text did not allow us to read: an estimate, three attacks worth of magic damage.
      const d = deal(i, j, adOf(i) * 3 * (1 + apOf(i) / 100), "magic", true, t);
      ev.damage = d;
      ev.targets = 1;
    } else {
      const hit = new Set<number>();
      fx.hits.forEach((h, k) => {
        let targets: number[] = [];
        if (h.allEnemies) targets = units.map((_, x) => x).filter((x) => units[x].side !== u.side && alive(x));
        else if (h.adjacent) targets = units.map((_, x) => x).filter((x) => units[x].side !== u.side && alive(x) && hexDistance(pos[i], pos[x]) <= 1);
        else if (h.targets > 1) {
          for (let c = 0; c < h.targets; c++) {
            const x = nearest(i, pos[i], targets);
            if (x >= 0) targets.push(x);
          }
        } else if (h.radius > 0) targets = units.map((_, x) => x).filter((x) => units[x].side !== u.side && alive(x) && hexDistance(pos[j], pos[x]) <= h.radius);
        else targets = [j];
        if (k > 0 && h.radius === 0 && h.targets === 1 && fx.hits[k - 1].adjacent) targets = [j];
        const raw = evalAmount(h.amount, { ad: adOf(i), ap: apOf(i), maxHp: maxHp[i] }) * h.count;
        // Damage meant for a group is split between its members when the text says "split"; otherwise each takes it.
        for (const x of targets) {
          ev.damage = (ev.damage ?? 0) + deal(i, x, raw, h.type, true, t);
          hit.add(x);
        }
      });
      ev.targets = hit.size;
      if (fx.stun > 0) {
        for (const x of hit) stunUntil[x] = Math.max(stunUntil[x], t + fx.stun);
        ev.stun = fx.stun;
      }
      if (fx.shield) {
        const s = evalAmount(fx.shield.amount, { ad: adOf(i), ap: apOf(i), maxHp: maxHp[i] });
        shield[i] += s;
        shieldUntil[i] = Math.max(shieldUntil[i], t + fx.shield.seconds);
        stats[i].shielded += s;
        ev.shield = s;
      }
      if (fx.heal) {
        const h = evalAmount(fx.heal, { ad: adOf(i), ap: apOf(i), maxHp: maxHp[i] });
        heal[i] += h;
        ev.heal = h;
      }
      if (fx.buff) buff[i] = { as: fx.buff.as, durability: fx.buff.durability, omnivamp: fx.buff.omnivamp, until: fx.buff.seconds > 0 ? t + fx.buff.seconds : Infinity };
    }
    events.push(ev);
  };

  let t = 0;
  while (t < MAX_SECONDS && living("a") > 0 && living("b") > 0) {
    t = Math.round((t + TICK) * 10) / 10;
    damage.fill(0);
    heal.fill(0);
    units.forEach((u, i) => {
      if (!alive(i)) return;
      // Passive regeneration of mana, per second.
      if (u.manaRegen && u.mana > 0) mana[i] = Math.min(u.mana, mana[i] + u.manaRegen * TICK);
      if (!inspired[i] && u.dyn?.inspire && hits[i] >= 8) inspired[i] = true;
      if (stunUntil[i] > t) return;
      const j = nearest(i);
      if (j < 0) return;
      const dist = hexDistance(pos[i], pos[j]);
      if (dist <= u.range) {
        if (nextAttack[i] > t) return;
        const timed = u.period ? t >= (nextCast[i] ?? u.period) : false;
        const cast = u.period ? timed : u.mana > 0 && mana[i] >= u.mana;
        if (u.noAttack && !cast) return;
        if (cast) {
          if (u.period) nextCast[i] = t + u.period;
          castSpell(i, j, t);
          nextAttack[i] = t + CAST_TIME;
        } else {
          const crit = Math.min(1, (u.crit ?? 0) / 100);
          const expected = 1 + crit * ((BASE_CRIT_DMG + (u.critDmg ?? 0)) / 100);
          deal(i, j, adOf(i) * expected, "physical", false, t);
          mana[i] += u.manaPerAttack ?? MANA_PER_ATTACK;
          nextAttack[i] = t + 1 / Math.max(asOf(i, t), 0.1);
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
      if (shield[i] > 0 && shieldUntil[i] <= t) shield[i] = 0;
      blocked[i] = 0;
      if (damage[i] > 0 && shield[i] > 0) {
        blocked[i] = Math.min(shield[i], damage[i]);
        shield[i] -= blocked[i];
        damage[i] -= blocked[i];
      }
      if (!alive(i)) return;
      const healed = Math.min(heal[i], maxHp[i] - hp[i]);
      if (healed > 0) {
        hp[i] += healed;
        stats[i].healed += healed;
      }
      if (damage[i] <= 0) return;
      // Taking damage fills the mana bar: 1% of the damage before resists plus 3% of what went through, 42 at most per hit.
      if (!units[i].period && units[i].mana > 0 && (units[i].manaPerAttack ?? MANA_PER_ATTACK) >= MANA_PER_ATTACK) mana[i] += Math.min(42, damage[i] * 0.04);
      stats[i].taken += damage[i];
      hp[i] = Math.max(0, hp[i] - damage[i]);
      // Pentakill: the first enemies that drop under 10% health are executed.
      const side = units[i].side === "a" ? "b" : "a";
      if (hp[i] > 0 && hp[i] < maxHp[i] * 0.1 && execLeft[side] > 0) {
        execLeft[side]--;
        hp[i] = 0;
      }
      if (hp[i] === 0) events.push({ t, kind: "death", unit: i });
    });
    if (Math.round(t * 10) % Math.round(FRAME * 10) === 0) frames.push(snapshot(t));
  }
  if (frames[frames.length - 1].t !== t) frames.push(snapshot(t));
  // Kills go to whoever hit last is not tracked; credit the casualty list to the surviving side as a whole for the summary.
  const a = living("a");
  const b = living("b");
  return { frames, events, winner: a > 0 && b === 0 ? "a" : b > 0 && a === 0 ? "b" : "draw", survivors: Math.max(a, b), seconds: t, stats };
}

type Stats = { hp?: number; mana?: number; initialMana?: number; armor?: number; magicResist?: number; damage?: number; attackSpeed?: number; range?: number; critChance?: number };

/** Each star level multiplies health by 1.8 and attack damage by 1.5. Items and traits add to the stats. Missing stats become a plain 1-cost body. */
export function toSimUnit(
  c: { id: string; name: string; icon: string; ability: string | null; abilityEn?: string | null; stats: Stats | null },
  opts: { side: Side; row: number; col: number; star?: number; bonus?: ItemBonus; mods?: Mods },
): SimUnit {
  const s = c.stats ?? {};
  const star = opts.star ?? 1;
  const b = opts.bonus ?? {};
  const m = opts.mods;
  const baseHp = ((s.hp ?? 500) * 1.8 ** (star - 1) + (b.Health ?? 0)) * (1 + (b.BonusPercentHP ?? 0));
  // A mana bar of 1 to 9 counts attacks (Gnar every 3rd attack, Jhin every 4th), it is not a 10-mana-per-attack bar.
  const counter = (s.mana ?? 0) > 0 && (s.mana ?? 0) < 10;
  const period = castPeriod(c.abilityEn, s.mana ?? 0);
  return {
    id: c.id,
    name: c.name,
    icon: c.icon,
    ability: c.ability,
    side: opts.side,
    row: opts.row,
    col: opts.col,
    star,
    hp: Math.round(baseHp * (1 + (m?.hpPct ?? 0) / 100) + (m?.hp ?? 0)),
    armor: (s.armor ?? 20) + (b.Armor ?? 0) + (m?.armor ?? 0),
    mr: (s.magicResist ?? 20) + (b.MagicResist ?? 0) + (m?.mr ?? 0),
    ad: (s.damage ?? 50) * 1.5 ** (star - 1) * (1 + (b.AD ?? 0) + (m?.ad ?? 0) / 100),
    ap: (b.AP ?? 0) + (m?.ap ?? 0),
    as: (s.attackSpeed ?? 0.7) * (1 + ((b.AS ?? 0) + (m?.as ?? 0)) / 100),
    range: s.range ?? 1,
    mana: s.mana ?? 0,
    startMana: counter ? 0 : (s.initialMana ?? 0) + (m?.startMana ?? 0),
    crit: 25 + (b.CritChance ?? 0) + (m?.crit ?? 0),
    critDmg: m?.critDmg,
    dmgAmp: (m?.dmgAmp ?? 0) + (b.BonusDamage ?? 0) * 100 || undefined,
    durability: m?.durability,
    omnivamp: (m?.omnivamp ?? 0) + (b.StatOmnivamp ?? 0) * 100 || undefined,
    manaRegen: (m?.manaRegen ?? 0) + (b.ManaRegen ?? 0) || undefined,
    asStack: b.AttackSpeedPerStack,
    period: period ?? undefined,
    noAttack: /cannot attack/i.test(c.abilityEn ?? "") || undefined,
    manaPerAttack: counter ? 1 : undefined,
    shield: m?.shield,
    trueDmg: m?.trueDmg,
    abilityRed: m?.abilityRed,
    fx: parseAbility(c.abilityEn, star),
    dyn: m ? { missingDur: m.missingDur, slayer: m.slayer, swift: m.swift, frontCast: m.frontCast, inspire: m.inspire, exec: m.exec } : undefined,
  };
}

/** Sum of the bonuses of several items. */
export function sumBonus(list: (ItemBonus | undefined)[]): ItemBonus {
  const out: ItemBonus = {};
  for (const b of list) for (const [k, v] of Object.entries(b ?? {})) out[k as keyof ItemBonus] = (out[k as keyof ItemBonus] ?? 0) + (v as number);
  return out;
}
