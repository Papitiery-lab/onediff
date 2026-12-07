// Team builder: the traits an army of champions activates.

/** Champions on a team (the board holds 10 at level 10). */
export const MAX_TEAM = 10;

export type BuilderChampion = {
  id: string;
  name: string;
  cost: number;
  icon: string;
  traits: string[];
  stats: { hp?: number; mana?: number; initialMana?: number; armor?: number; magicResist?: number; damage?: number; attackSpeed?: number; range?: number } | null;
  ability: string | null;
};
export type BuilderTrait = { id: string; name: string; icon: string; tiers: number[]; kind: string };

export type ActiveTrait = {
  trait: BuilderTrait;
  count: number;
  /** Highest tier reached (0 when none). */
  tier: number;
  /** Next tier to reach, or null. */
  next: number | null;
};

/** Traits of a team, active ones first. A trait without tiers (unique) is active at one champion. */
export function activeTraits(team: BuilderChampion[], traits: BuilderTrait[]): ActiveTrait[] {
  const counts = new Map<string, number>();
  for (const c of team) for (const n of new Set(c.traits)) counts.set(n, (counts.get(n) ?? 0) + 1);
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

/** Ids of a team in a link ("a,b,c"), only the ones that exist, at most `max`. */
export function parseTeam(raw: string | undefined, all: BuilderChampion[], max: number): BuilderChampion[] {
  const out: BuilderChampion[] = [];
  for (const id of (raw ?? "").split(",")) {
    const c = all.find((x) => x.id === id);
    if (c && !out.includes(c) && out.length < max) out.push(c);
  }
  return out;
}
