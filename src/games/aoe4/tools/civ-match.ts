/**
 * "Which civ is for me?" (benchmark 22/12, Martin): a short questionnaire on how the player likes to play, matched against
 * each civilization's play style. The styles are 1DIFF's reading of the civs (0 to 3 per trait, Martin may correct them);
 * how fast a civ ends its games, how often it is picked and how often it wins are measured live by aoe4world in the mode
 * the player chose.
 */

export const TRAITS = ["early", "boom", "late", "cav", "range", "inf", "siege", "def", "mobile", "naval"] as const;
export type Trait = (typeof TRAITS)[number];
type Profile = Record<Trait, number> & { /** 1 easy to pick up, 3 many mechanics. */ cx: 1 | 2 | 3 };

const p = (early: number, boom: number, late: number, cav: number, range: number, inf: number, siege: number, def: number, mobile: number, naval: number, cx: 1 | 2 | 3): Profile =>
  ({ early, boom, late, cav, range, inf, siege, def, mobile, naval, cx });

/** Play style of each civilization (aoe4world slugs). Elephants count as cavalry (Martin, 21/12). */
export const CIV_STYLES: Record<string, Profile> = {
  //                          early boom late cav range inf siege def mobile naval cx
  abbasid_dynasty:      p(1, 2, 2, 1, 1, 1, 1, 1, 1, 1, 2),
  ayyubids:             p(2, 1, 2, 2, 1, 1, 2, 1, 2, 1, 2),
  byzantines:           p(1, 2, 2, 2, 1, 2, 1, 2, 1, 2, 3),
  chinese:              p(1, 2, 3, 1, 2, 1, 3, 2, 1, 2, 3),
  delhi_sultanate:      p(2, 1, 2, 2, 1, 2, 2, 2, 0, 1, 2),
  english:              p(2, 2, 1, 1, 3, 2, 1, 3, 0, 1, 1),
  french:               p(3, 2, 1, 3, 2, 1, 2, 1, 3, 2, 1),
  golden_horde:         p(2, 2, 1, 3, 2, 1, 1, 0, 3, 0, 2),
  house_of_lancaster:   p(2, 3, 2, 2, 2, 2, 1, 2, 1, 1, 2),
  holy_roman_empire:    p(2, 1, 2, 1, 1, 3, 2, 2, 0, 1, 1),
  japanese:             p(2, 2, 2, 2, 2, 2, 2, 1, 1, 2, 3),
  jeanne_darc:          p(3, 1, 2, 3, 1, 1, 2, 1, 2, 1, 2),
  jin_dynasty:          p(2, 2, 2, 3, 2, 1, 2, 1, 3, 1, 3),
  knights_templar:      p(2, 1, 2, 3, 1, 2, 1, 3, 1, 1, 2),
  malians:              p(2, 2, 2, 1, 2, 2, 1, 2, 2, 1, 3),
  macedonian_dynasty:   p(2, 1, 2, 2, 1, 3, 1, 1, 1, 1, 2),
  mongols:              p(3, 3, 1, 3, 3, 0, 1, 0, 3, 1, 3),
  order_of_the_dragon:  p(2, 0, 2, 2, 1, 3, 1, 1, 0, 0, 1),
  ottomans:             p(1, 2, 3, 2, 1, 2, 3, 1, 1, 2, 2),
  rus:                  p(3, 2, 2, 3, 2, 1, 1, 2, 2, 1, 2),
  scots:                p(1, 2, 2, 1, 2, 3, 1, 3, 1, 1, 2),
  sengoku_daimyo:       p(2, 2, 2, 2, 2, 2, 1, 1, 2, 1, 3),
  tughlaq_dynasty:      p(1, 2, 2, 2, 1, 2, 2, 2, 0, 1, 2),
  vikings:              p(3, 2, 1, 1, 1, 3, 1, 0, 2, 3, 2),
  zhu_xis_legacy:       p(1, 2, 3, 1, 2, 2, 3, 2, 0, 2, 3),
};

export type Weights = Partial<Record<Trait, number>>;
/** One question: each answer leans towards some traits (or says something about the player: level, mode, popularity). */
export type Question = { id: string; answers: Weights[] };

/** Style questions; the texts are in the messages (Aoe4CivMatch.q_<id> and q_<id>_<n>). */
export const QUESTIONS: Question[] = [
  { id: "length", answers: [{ early: 2, mobile: 1 }, { early: 1, boom: 1 }, { boom: 1, late: 1 }, { late: 2, def: 1 }] },
  { id: "opening", answers: [{ early: 2, mobile: 1 }, { boom: 1, early: 1 }, { boom: 2 }, { def: 2 }] },
  { id: "unit", answers: [{ cav: 2, mobile: 1 }, { inf: 2 }, { range: 2 }, { siege: 2, late: 1 }] },
  { id: "raid", answers: [{ mobile: 2, early: 1 }, { mobile: 1 }, { late: 1, siege: 1 }, { def: 1 }] },
  { id: "defense", answers: [{ def: -1, mobile: 1 }, {}, { def: 1 }, { def: 2 }] },
  { id: "water", answers: [{ naval: -1 }, {}, { naval: 1 }, { naval: 2 }] },
  { id: "fight", answers: [{ mobile: 2 }, { siege: 2 }, { range: 1, late: 1 }, { def: 1, late: 1 }] },
];
/** How many mechanics the player wants: 1 simple, 2 some, 3 many. */
export const COMPLEXITY_ANSWERS = [1, 2, 3] as const;
export const LEVELS = ["new", "mid", "good"] as const;
export const MODES = ["rm_solo", "rm_2v2", "rm_3v3"] as const;
export const POPULARITY = ["avoid", "neutral", "strong"] as const;

export type Answers = {
  /** Answer index per style question id. */
  style: Record<string, number>;
  complexity: (typeof COMPLEXITY_ANSWERS)[number];
  level: (typeof LEVELS)[number];
  mode: (typeof MODES)[number];
  popularity: (typeof POPULARITY)[number];
};

/** What aoe4world measures for a civ in one mode (percentages, seconds). */
export type CivNumbers = { winRate: number; pickRate: number; durationMedian?: number };

export type Match = {
  civ: string;
  /** 0 to 100. */
  score: number;
  /** The traits that weigh most for this player, strongest first. */
  reasons: Trait[];
  numbers: CivNumbers | null;
};

/** The player's taste: summed weights of their answers. */
export function taste(style: Record<string, number>): Weights {
  const w: Weights = {};
  for (const q of QUESTIONS) {
    const a = q.answers[style[q.id]];
    if (!a) continue;
    for (const [t, v] of Object.entries(a) as [Trait, number][]) w[t] = (w[t] ?? 0) + v;
  }
  return w;
}

/**
 * Civs ranked for this player. Style counts most (how well the civ's strengths meet the player's tastes); then the
 * mechanics they want (a new player is steered away from the hardest civs), measured game length when they said how long
 * they like their games, and popularity or strength in their mode as they asked.
 */
export function matchCivs(a: Answers, stats: Record<string, CivNumbers>): Match[] {
  const w = taste(a.style);
  const positive = Object.values(w).reduce((s, v) => s + Math.max(0, v), 0) || 1;
  const wantCx = a.level === "new" ? Math.min(a.complexity, 1) : a.level === "mid" ? Math.min(a.complexity, 2) : a.complexity;
  const durations = Object.values(stats).map((s) => s.durationMedian).filter((d): d is number => typeof d === "number" && d > 0);
  const mean = durations.reduce((s, d) => s + d, 0) / (durations.length || 1);
  const sd = Math.sqrt(durations.reduce((s, d) => s + (d - mean) ** 2, 0) / (durations.length || 1)) || 1;
  const tempo = (w.early ?? 0) - (w.late ?? 0);

  const raw = Object.entries(CIV_STYLES).map(([civ, prof]) => {
    const parts = TRAITS.map((t) => ({ t, v: (w[t] ?? 0) * prof[t] }));
    let score = (parts.reduce((s, x) => s + x.v, 0) / (positive * 3)) * 100;
    score -= Math.abs(prof.cx - wantCx) * 12;
    const n = stats[civ] ?? null;
    if (n?.durationMedian && tempo !== 0) score += Math.sign(tempo) * Math.max(-2, Math.min(2, (mean - n.durationMedian) / sd)) * 4;
    if (n) {
      if (a.popularity === "avoid") score -= n.pickRate * 2;
      else score += (n.winRate - 50) * (a.popularity === "strong" ? 2.5 : 0.8);
    }
    const reasons = parts.filter((x) => x.v > 0).sort((x, y) => y.v - x.v).slice(0, 3).map((x) => x.t);
    return { civ, score, reasons, numbers: n };
  });
  // Shown out of 100: the best match is 100 only if it meets every taste.
  return raw
    .map((m) => ({ ...m, score: Math.max(0, Math.min(100, Math.round(m.score))) }))
    .sort((x, y) => y.score - x.score || x.civ.localeCompare(y.civ));
}
