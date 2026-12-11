import { speciesById, statValue, type Species } from "./dex";

/** The level 50 Speed of a Pokémon at the points that matter: none, 32 (neutral nature) and 32 with a Speed nature. */
export type SpeedRow = { species: Species; usage: number; base: number; none: number; max: number; plus: number; scarf: number };

export function speedTiers(mons: { id: string; usage: number }[]): SpeedRow[] {
  const rows: SpeedRow[] = [];
  for (const { id, usage } of mons) {
    const species = speciesById(id);
    if (!species) continue;
    const base = species.stats[5];
    const plus = statValue("spe", base, 32, 1);
    rows.push({ species, usage, base, none: statValue("spe", base, 0, 0), max: statValue("spe", base, 32, 0), plus, scarf: Math.floor(plus * 1.5) });
  }
  return rows.sort((a, b) => b.plus - a.plus || b.usage - a.usage);
}
