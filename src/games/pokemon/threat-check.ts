import { calcDamage, NO_FIELD, noBoosts, type Combatant } from "./calc";
import { speciesById } from "./dex";
import type { Preset } from "./presets";
import type { SetData } from "./showdown";

/**
 * "Does my team survive the most played Pokémon?" Each threat uses its usual set; for each member of the team we
 * take the strongest hit of the threat's attacks (no critical, no boost, doubles field) with the verified damage
 * calculator. A hit of 100 % or more at full health counts as a knock-out. Spread moves, Protect and speed are
 * not considered, so this is a guide to the weak spots, not a verdict.
 */
export type Threat = { id: string; preset: Preset };
export type Hit = { threat: string; move: string; maxPct: number; minPct: number };
export type MemberReport = { species: string; ko: Hit[]; worst: Hit | null };

const fighter = (species: ReturnType<typeof speciesById>, s: { item: string; ability: string; nature: string; points: Combatant["points"] }): Combatant | null =>
  species ? { species, item: s.item, ability: s.ability, nature: s.nature, points: s.points, boosts: noBoosts(), burned: false, hpPct: 100 } : null;

export function threatReport(team: SetData[], threats: Threat[]): MemberReport[] {
  const field = { ...NO_FIELD, doubles: true };
  return team.map((m) => {
    const me = fighter(speciesById(m.species), m);
    const hits: Hit[] = [];
    if (me) {
      for (const th of threats) {
        const att = fighter(speciesById(th.id), th.preset);
        if (!att || th.id === m.species) continue;
        let best: Hit | null = null;
        for (const mv of th.preset.moves) {
          const r = calcDamage(att, me, mv, field, { crit: false });
          if (r.note !== "none" && r.note !== "variable") continue;
          if (!best || r.maxPct > best.maxPct) best = { threat: th.id, move: mv, maxPct: Math.round(r.maxPct), minPct: Math.round(r.minPct) };
        }
        if (best && best.maxPct > 0) hits.push(best);
      }
    }
    hits.sort((a, b) => b.maxPct - a.maxPct);
    return { species: m.species, ko: hits.filter((h) => h.maxPct >= 100), worst: hits[0] ?? null };
  });
}
