/* The most useful spells first, for a gear and a kind of fight. */
import { per } from "./bonus";
import { spellHit, type Target } from "./damage";
import { cheap, MOVES, quiet, tried, value } from "./deck";
import { usable } from "./duel";
import { hopedPush, thrustOf } from "./pushes";
import type { Sheet } from "./sheet";
import { duelFamiliesOf, type Family, type SimSpell } from "./spells";
import { creatureOf, worthOf } from "./summons";

/** On the Poutch, which strikes nobody, alone against one player, or in a team. */
export type Fight = "poutch" | "solo" | "team";
/** What counts the most in each fight. On the Poutch: the damage, then what raises it. */
const WEIGHT: Record<Fight, Record<Family, number>> = {
  poutch: { hit: 1, bonus: 0.85, trap: 0.7, summon: 0.6, move: 0.35, guard: 0.2 },
  solo: { hit: 1, bonus: 0.75, trap: 0.65, summon: 0.6, move: 0.7, guard: 0.7 },
  team: { hit: 1, bonus: 0.8, trap: 0.65, summon: 0.6, move: 0.7, guard: 0.8 },
};
/** From this much heal bonus on, a gear is made to keep its team alive. */
const HEALER = 40;
const PLAIN: Target = { resistPct: per(() => 0), resistFlat: per(() => 0) };
/** A spell in a kind that is not its first one counts for less there: a blow that also gives a little shield stays a blow. */
const SIDE = 0.6;
/** What a trial cannot measure, such as a state, still counts for this much of its kind. */
const UNMEASURED = 0.3;

/** How useful each spell is, from 0 to 1: compared with the best one of its kind, then weighed for this fight. Tried in the rules of our fights, with this gear. */
export function worthIn(cls: number, sheet: Sheet, spells: SimSpell[], fight: Fight): Map<number, number> {
  const known = spells.filter((s) => !s.weapon && usable(s));
  const heals = (sheet.aid.heal ?? 0) >= HEALER && fight === "team";
  const rows = tried(cls, quiet(sheet), known).map((f) => {
    const s = f.spell;
    const kinds = duelFamiliesOf(s);
    const push = thrustOf(s) ? hopedPush(s, sheet.atk, PLAIN) : 0;
    const raw = (k: Family): number => {
      // Around its caster only, it struck nobody in the trial: what it deals is known all the same.
      if (k === "hit") return ((f.hit || (s.hits.length ? (spellHit(s.hits, s.status === "random", sheet.atk, PLAIN)?.avg ?? 0) : 0)) + push) / cheap(s);
      if (k === "bonus") return value([...f.self, ...f.ally.filter((g) => !f.self.some((x) => x.stat === g.stat)), ...f.foe.filter((g) => g.stat === "taken")].filter((g) => g.stat !== "shield")) / cheap(s);
      if (k === "guard") return (Math.min(f.heal, sheet.life * 0.3) + f.shield) / cheap(s);
      if (k === "move") return (f.move ? (MOVES[f.move] ?? 1) : 0.5) / Math.sqrt(cheap(s));
      if (k === "summon") {
        const made = s.summon?.rows.at(-1);
        const c = made && creatureOf(made.id, made.rank);
        if (!c) return 0;
        const w = worthOf(c, { atk: sheet.atk, life: sheet.life, mp: sheet.mp, crit: sheet.crit, range: sheet.range });
        return (w.life * 0.15 + w.ap * (w.atk.power + Math.max(...Object.values(w.atk.chars)))) / cheap(s);
      }
      return f.hit / cheap(s) + s.level / 1000;
    };
    return { id: s.id, kinds: kinds.map((k) => [k, raw(k)] as const) };
  });
  const top = new Map<Family, number>();
  for (const r of rows) for (const [k, n] of r.kinds) top.set(k, Math.max(top.get(k) ?? 0, n));
  const weight = { ...WEIGHT[fight], ...(heals ? { guard: 1.05 } : {}) };
  return new Map(rows.map((r) => [r.id, Math.max(0, ...r.kinds.map(([k, n], i) => Math.max(top.get(k) ? n / top.get(k)! : 0, n ? 0 : UNMEASURED) * weight[k] * (i && k !== "guard" && k !== "bonus" ? SIDE : 1)))]));
}
