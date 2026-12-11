// Team builder: the traits an army of champions activates.

/** Champions on a team (the board holds 10 at level 10). */
export const MAX_TEAM = 10;
/** Emblems a team can hold (a player rarely gets more than a few). */
export const MAX_EMBLEMS = 4;

export type BuilderChampion = {
  id: string;
  name: string;
  cost: number;
  icon: string;
  traits: string[];
  stats: { hp?: number; mana?: number; initialMana?: number; armor?: number; magicResist?: number; damage?: number; attackSpeed?: number; range?: number } | null;
  ability: string | null;
  /** English text of the ability, for the simulation. */
  abilityEn?: string | null;
};
export type BuilderTrait = { id: string; name: string; icon: string; tiers: number[]; kind: string; /** English name, desc and tier texts for the simulation. */ key?: string; descEn?: string; levelsEn?: Record<string, string> };

export type ActiveTrait = {
  trait: BuilderTrait;
  count: number;
  /** Highest tier reached (0 when none). */
  tier: number;
  /** Next tier to reach, or null. */
  next: number | null;
};

/** Traits of a team, active ones first. A trait without tiers (unique) is active at one champion. */
export function activeTraits(team: BuilderChampion[], traits: BuilderTrait[], emblems: string[] = []): ActiveTrait[] {
  const counts = new Map<string, number>();
  for (const c of team) for (const n of new Set(c.traits)) counts.set(n, (counts.get(n) ?? 0) + 1);
  // An emblem (given by its trait id) counts as one more member of its trait, held by a champion that has not got it.
  for (const id of emblems) {
    const name = traits.find((t) => t.id === id)?.name;
    if (name) counts.set(name, (counts.get(name) ?? 0) + 1);
  }
  return [...counts.entries()]
    .map(([name, count]) => {
      const trait = traits.find((t) => t.name === name) ?? { id: name, name, icon: "", tiers: [], kind: "" };
      const reached = trait.tiers.filter((t) => t <= count);
      const tier = reached.length ? reached[reached.length - 1] : trait.tiers.length === 0 ? 1 : 0;
      const next = trait.tiers.find((t) => t > count) ?? null;
      return { trait, count, tier, next };
    })
    .sort((a, b) => Number(b.tier > 0) - Number(a.tier > 0) || b.count - a.count || a.trait.name.localeCompare(b.trait.name));
}

/** Emblems in a link ("a,b"): trait ids that exist and can reach a tier, at most `max`. */
export function parseEmblems(raw: string | undefined, traits: BuilderTrait[], max: number): string[] {
  const ok = new Set(traits.filter((t) => t.tiers.length >= 2).map((t) => t.id));
  return (raw ?? "").split(",").filter((id) => ok.has(id)).slice(0, max);
}

/** Ids of a team in a link ("a,b,c"), only the ones that exist, at most `max`. */
export function parseTeam(raw: string | undefined, all: BuilderChampion[], max: number): BuilderChampion[] {
  const out: BuilderChampion[] = [];
  for (const id of (raw ?? "").split(",")) {
    const c = all.find((x) => x.id === id);
    if (c && !out.includes(c) && out.length < max) out.push(c);
  }
  return out;
}

export type Suggestion = { name: string; ids: string[]; score: number };

/**
 * Team ideas computed from the set itself (no game statistics): for the traits that reach the highest tiers, the roster that
 * lights the most tiers with `size` champions, cheap ones first. Not a ranking: a starting point to adapt.
 */
export function suggestTeams(champions: BuilderChampion[], traits: BuilderTrait[], size: number, count: number): Suggestion[] {
  const tiered = traits.filter((t) => t.tiers.length >= 2);
  const scoreOf = (team: BuilderChampion[]) => activeTraits(team, traits).reduce((n, a) => n + (a.tier > 0 && a.trait.tiers.length ? a.tier : 0), 0);
  const out: Suggestion[] = [];
  for (const trait of tiered) {
    const core = champions.filter((c) => c.traits.includes(trait.name)).sort((x, y) => x.cost - y.cost);
    if (core.length < trait.tiers[0]) continue;
    const team: BuilderChampion[] = core.slice(0, Math.min(core.length, trait.tiers.filter((t) => t <= core.length && t <= size).pop() ?? trait.tiers[0], size));
    while (team.length < size) {
      const pool = champions.filter((c) => !team.includes(c));
      if (!pool.length) break;
      const best = pool.map((c) => ({ c, s: scoreOf([...team, c]) })).sort((x, y) => y.s - x.s || x.c.cost - y.c.cost)[0];
      team.push(best.c);
    }
    out.push({ name: trait.name, ids: team.map((c) => c.id), score: scoreOf(team) });
  }
  return out.sort((x, y) => y.score - x.score).slice(0, count);
}
