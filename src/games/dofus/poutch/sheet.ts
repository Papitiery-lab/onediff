import type { Catalog } from "../catalog-lite";
import { computeBuild, pointsFrom, SLOT_IDS, STAT_FROM, type Build } from "../model";
import type { Attacker, PerElement } from "./damage";

/** What protects a character: % and flat resistances by element, then against pushes, critical hits, and hits from beside or from afar. */
export type Resists = { pct: PerElement; flat: PerElement; push: number; crit: number; melee: number; ranged: number };
/** Wisdom, and the lines of the gear that heal, hold back, get away, dodge or take AP and MP. Agility and wisdom come on top (`aidOf`). */
export type Aid = { wis: number; heal: number; lock: number; flee: number; apDodge: number; mpDodge: number; apLoss: number; mpLoss: number };
export const NO_AID: Aid = { wis: 0, heal: 0, lock: 0, flee: 0, apDodge: 0, mpDodge: 0, apLoss: 0, mpLoss: 0 };
/** One point of lock and flee every 10 of agility; of dodge and removal every 10 of wisdom (STAT_FROM in model.ts). Counted live, for agility and wisdom move during a fight. */
export function aidOf(a: Aid, agi: number): Aid {
  const [move, mind] = [pointsFrom(agi), pointsFrom(a.wis)];
  return { ...a, lock: a.lock + move, flee: a.flee + move, apDodge: a.apDodge + mind, mpDodge: a.mpDodge + mind, apLoss: a.apLoss + mind, mpLoss: a.mpLoss + mind };
}
/** What a build is worth in a fight. */
export type Sheet = { atk: Attacker; ap: number; mp: number; range: number; crit: number; life: number; summons: number; init: number; res: Resists; aid: Aid };

/** Item lines "Trap power" and "Trap damage", by effect id. */
const TRAP_POWER = 106;
const TRAP_DAMAGE = 112;

/** Totals of the build. computeBuild already caps what the gear gives. The passives of Dofus and legendary items are left out, for the fight plays them (duel-worn.ts), unless `passives` says how many times each counts. */
export function sheetOf(b: Pick<Build, "level" | "roll" | "slots" | "points" | "scrolls" | "cls"> | null, cat: Catalog, passives?: Build["passives"]): Sheet {
  const build = { id: "p", at: "", name: "", note: "", ...(b ?? { cls: "", level: 200, roll: "max" as const, scrolls: false, slots: {}, points: { vit: 0, wis: 0, str: 0, int: 0, cha: 0, agi: 0 } }), passives };
  const s = computeBuild(build, cat.itemById, cat.setById, cat.classBySlug.get(build.cls)).stats;
  // The build counts what agility and wisdom add; the fight adds it itself (`aidOf`), so only the lines of the gear are kept here.
  const line = (k: string) => s[k] - pointsFrom(s[STAT_FROM[k]]);
  // Lines for traps only are not in the character sheet: read on the items.
  const forTraps = (id: number) => SLOT_IDS.flatMap((slot) => cat.itemById.get(build.slots[slot] ?? -1)?.f ?? []).filter((f) => f[0] === id)
    .reduce((n, f) => n + (build.roll === "max" ? f[2] : build.roll === "min" ? f[1] : Math.round((f[1] + f[2]) / 2)), 0);
  return {
    ap: s.ap, mp: s.mp, range: s.range, crit: s.crit, summons: s.summons, life: 50 + 5 * build.level + s.vit, init: s.init,
    res: {
      pct: { neutral: s.resNeutral, earth: s.resEarth, fire: s.resFire, water: s.resWater, air: s.resAir },
      flat: { neutral: s.flatResNeutral, earth: s.flatResEarth, fire: s.flatResFire, water: s.flatResWater, air: s.flatResAir },
      push: s.pushRes, crit: s.critRes, melee: s.meleeRes, ranged: s.rangedRes,
    },
    aid: { wis: s.wis, heal: s.heal, lock: line("lock"), flee: line("flee"), apDodge: line("apDodge"), mpDodge: line("mpDodge"), apLoss: line("apLoss"), mpLoss: line("mpLoss") },
    atk: {
      chars: { neutral: s.str, earth: s.str, fire: s.int, water: s.cha, air: s.agi }, power: s.power, damage: s.dmg,
      elementDamage: { neutral: s.dmgNeutral, earth: s.dmgEarth, fire: s.dmgFire, water: s.dmgWater, air: s.dmgAir },
      critDamage: s.critDmg, spellPct: s.spellDmg, weaponPct: s.weaponDmg, meleePct: s.meleeDmg, rangedPct: s.rangedDmg, finalPct: s.finalDmg, pushDamage: s.pushDmg, level: build.level,
      trapPower: forTraps(TRAP_POWER), trapDamage: forTraps(TRAP_DAMAGE),
    },
  };
}
