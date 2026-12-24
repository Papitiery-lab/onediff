import { ALL_KNOWLEDGE, type Knowledge } from "./knowledge";
import { ARCHETYPES, type Archetype } from "./arena/teams";
import type { RefTeam } from "./teams/refs";

/**
 * Team styles (the archetypes of arena/teams.ts) as guide pages: what the style is and how it plays (written texts),
 * how present it is in the Regulation M-D tournament teams (counted), and what creators say about it (their videos).
 * A style seen in few teams is shown as such: the guide then rests on little data.
 */
export const STYLES: Archetype[] = ARCHETYPES;

/** Words that tie a creator tip to a style (whole words, accents and case ignored). Offense is left to the team plans. */
const KEYWORDS: Record<Archetype, string[]> = {
  rain: ["pluie", "rain", "crachin", "pelipper", "bekipan"],
  sun: ["soleil", "sun", "secheresse", "torkoal", "chartor"],
  sand: ["sable", "sand", "tyranocif", "hippodocus"],
  snow: ["neige", "snow", "grele", "alerte neige", "blizzard"],
  trickroom: ["distorsion", "trick room"],
  tailwind: ["vent arriere", "tailwind"],
  perishtrap: ["requiem", "perish song"],
  bulky: ["bulky", "resistante", "tanky", "pivot", "pivots", "installation", "s installer", "balayer", "encaisser", "danse lames", "bulk up", "soin", "recuperation"],
  balance: ["equilibree", "equilibre", "solide", "defensive", "stall", "balance"],
  offense: ["offensive", "agressive", "hyper offensive", "hyper offense"],
};

const flat = (s: string) => ` ${s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, " ").trim()} `;

/** The creator entries that speak of a style, plans and tips first. */
export function styleKnowledge(arch: Archetype, all: Knowledge[] = ALL_KNOWLEDGE): Knowledge[] {
  const keys = KEYWORDS[arch].map((k) => ` ${flat(k).trim()} `);
  const rank: Record<Knowledge["kind"], number> = { plan: 0, tip: 1, reflex: 2, counter: 3, build: 4 };
  return all
    .filter((k) => {
      const text = flat([k.title, k.fr, ...k.tags].join(" "));
      return keys.some((w) => text.includes(w));
    })
    .sort((a, b) => rank[a.kind] - rank[b.kind] || (b.date ?? "").localeCompare(a.date ?? ""));
}

export type StyleStat = {
  arch: Archetype;
  teams: number;
  /** Percent of the teams read (one decimal). */
  share: number;
  /** The Pokémon most seen in the style's teams. */
  top: { id: string; n: number }[];
  /** The most recent teams of the style. */
  examples: RefTeam[];
  /** Few teams: the guide rests on little data. */
  thin: boolean;
};

/** Under this share of the teams, or fewer teams than this, a style is called thin. */
export const THIN_SHARE = 5;
export const THIN_TEAMS = 6;

export function styleStats(teams: RefTeam[], archOf: (t: RefTeam) => Archetype): StyleStat[] {
  const by = new Map<Archetype, RefTeam[]>(STYLES.map((a) => [a, []]));
  for (const t of teams) by.get(archOf(t))?.push(t);
  return STYLES.map((arch) => {
    const list = by.get(arch) ?? [];
    const count = new Map<string, number>();
    for (const t of list) for (const id of new Set(t.mons)) count.set(id, (count.get(id) ?? 0) + 1);
    const share = teams.length ? Math.round((list.length / teams.length) * 1000) / 10 : 0;
    return {
      arch,
      teams: list.length,
      share,
      top: [...count].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 8).map(([id, n]) => ({ id, n })),
      examples: [...list].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 4),
      thin: list.length < THIN_TEAMS || share < THIN_SHARE,
    };
  });
}
