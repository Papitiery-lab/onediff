import type { BuffStat } from "../spell-damage";
import type { Attacker, Element, PerElement } from "./damage";
import { climbs } from "./iop";
import type { Hook, Tune } from "./script";

/** A bonus in play. `who`: who has it, 0 for the player, else the number of a summon. `wait`: turns before it starts. `of`: the only spell it is for. `n`: its rank among the spell's bonuses. */
export type Active = { who: number; stat: BuffStat; value: number; turns: number; wait: number; spell: number; of?: number; n: number; once?: boolean; /** The cell it is about. */ at?: { x: number; y: number }; /** A poison or a heal of the end of the turn, not of its start. */ end?: true; /** Damage that comes once, when the wait is over. */ late?: true; /** Nothing makes it shorter. */ firm?: true; /** The state of the game it is, or belongs to. */ mark?: number; /** The spell chosen by its caster, when another one it set off gave this. */ root?: number; hook?: Hook; tune?: Tune };

const CHAR_STAT: Partial<Record<BuffStat, Element[]>> = { str: ["neutral", "earth"], int: ["fire"], cha: ["water"], agi: ["air"] };
export const per = (f: (e: Element) => number): PerElement => ({ neutral: f("neutral"), earth: f("earth"), fire: f("fire"), water: f("water"), air: f("air") });

/** Sum of the bonuses already started for a stat; `of` = for that spell only. */
export const total = (bonus: Active[], stat: BuffStat, of?: number) => bonus.filter((b) => b.stat === stat && b.wait === 0 && b.of === of).reduce((n, b) => n + b.value, 0);
/** The same sums for every stat at once: the computer asks for them thousands of times a turn. */
export function tally(bonus: Active[]): (stat: BuffStat) => number {
  if (!bonus.length) return () => 0;
  const sums = new Map<BuffStat, number>();
  for (const b of bonus) if (b.wait === 0 && b.of === undefined) sums.set(b.stat, (sums.get(b.stat) ?? 0) + b.value);
  return (stat) => sums.get(stat) ?? 0;
}
export const bonusOf = <T extends Active>(bonus: T[], who: number) => bonus.filter((b) => b.who === who);
/** One turn later: a bonus that climbs loses one step at a time, what waits comes closer, what runs wears off. */
export const nextTurn = (bonus: Active[]) => bonus.map((a, i) => (a.turns === 1 && a.wait === 0 && climbs(a.spell) && bonus.some((b, j) => j > i && b.spell === a.spell && b.who === a.who && b.n === a.n) ? a : a.wait > 0 ? { ...a, wait: a.wait - 1 } : a.turns > 0 ? { ...a, turns: a.turns - 1 } : a)).filter((a) => a.turns !== 0 || a.wait > 0);

/** The attacker with the bonuses cast during the fight. */
export function boosted(a: Attacker, bonus: Active[]): Attacker {
  if (!bonus.length) return a;
  const sum = tally(bonus);
  return { ...a, power: a.power + sum("power"), weaponPower: (a.weaponPower ?? 0) + sum("weaponPower"), damage: a.damage + sum("dmg"), critDamage: a.critDamage + sum("critDmg"), spellPct: a.spellPct + sum("spellDmg"), weaponPct: a.weaponPct + sum("weaponDmg"), meleePct: a.meleePct + sum("meleeDmg"), rangedPct: a.rangedPct + sum("rangedDmg"),
    finalPct: (a.finalPct ?? 0) + sum("finalDmg"), pushDamage: (a.pushDamage ?? 0) + sum("pushDmg"), chars: per((e) => a.chars[e] + (Object.keys(CHAR_STAT) as BuffStat[]).reduce((n, k) => n + (CHAR_STAT[k]?.includes(e) ? sum(k) : 0), 0)) };
}
