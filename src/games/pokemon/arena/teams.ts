import { speciesById } from "../dex";

/**
 * A short name for a team, from what it does: its weather, its speed control, or its plan, plus its key Pokémon
 * ("Pluie · Archaludon", "Distorsion · Kingambit"). Enough to tell forty reference teams apart at a glance.
 */
export type Archetype = "rain" | "sun" | "sand" | "snow" | "trickroom" | "perishtrap" | "tailwind" | "offense" | "balance";
export const ARCHETYPES: Archetype[] = ["rain", "sun", "sand", "snow", "trickroom", "perishtrap", "tailwind", "offense", "balance"];
const TRAPS = ["Shadow Tag", "Arena Trap"];
const TRAP_MOVES = ["meanlook", "block", "spiderweb", "anchorshot", "spiritshackle", "jawlock"];

type SetLike = { species: string; ability: string; moves: string[]; item?: string };

const WEATHER: Record<string, Archetype> = { Drizzle: "rain", Drought: "sun", "Sand Stream": "sand", "Snow Warning": "snow" };
const SETTERS: Record<string, Archetype> = {
  pelipper: "rain", politoed: "rain", kyogre: "rain",
  torkoal: "sun", ninetales: "sun", charizardmegay: "sun", groudon: "sun",
  tyranitar: "sand", hippowdon: "sand", tyranitarmega: "sand",
  abomasnow: "snow", ninetalesalola: "snow", abomasnowmega: "snow",
};

/** The team's plan, read from its abilities, its weather setters and its speed control. */
export function archetypeOf(sets: SetLike[]): Archetype {
  const moves = new Set(sets.flatMap((s) => s.moves));
  // Perish Song with a way to keep the foes in: the most particular plan, so it is read first.
  if (moves.has("perishsong") && sets.some((s) => TRAPS.includes(s.ability) || speciesById(s.species)?.abilities.some((a) => TRAPS.includes(a)) || s.moves.some((m) => TRAP_MOVES.includes(m)))) return "perishtrap";
  for (const s of sets) {
    const sp = speciesById(s.species);
    // The usual weather setters count as such whatever ability the set lists (sets without statistics get the first one).
    const a = WEATHER[s.ability] ?? (sp && sp.abilities.length === 1 ? WEATHER[sp.abilities[0]] : undefined) ?? SETTERS[s.species];
    if (a) return a;
  }
  if (moves.has("trickroom")) return "trickroom";
  if (moves.has("tailwind")) return "tailwind";
  // Many strong attackers and few support moves: offense.
  const support = ["protect", "fakeout", "followme", "ragepowder", "helpinghand", "partingshot", "willowisp", "spore", "icywind", "electroweb", "snarl"];
  const supportCount = sets.filter((s) => s.moves.some((m) => support.includes(m) && m !== "protect")).length;
  return supportCount <= 1 ? "offense" : "balance";
}

/** The Pokémon a team is built around: its Méga, else the one with the highest attack stat. */
export function keyMon(sets: SetLike[]): string {
  const mons = sets.map((s) => speciesById(s.species)).filter((x) => !!x);
  const mega = mons.find((m) => m.mega);
  if (mega) return mega.id;
  const best = [...mons].sort((a, b) => Math.max(b.stats[1], b.stats[3]) - Math.max(a.stats[1], a.stats[3]))[0];
  return best?.id ?? sets[0]?.species ?? "";
}
