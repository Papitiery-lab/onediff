import { tl, lz } from "@/i18n/analysis-lang";
import type { OpeningKey } from "@/games/aoe4/analysis/insights";
import { tierFor, type TierProgress } from "@/core/gamification/tiers";
import { MASTERY_LADDER } from "./mastery";

/**
 * Style badges for AoE IV (validated by Martin, 05/12/2026): read on the last games, so they follow
 * the player's style and can be lost when it changes. Fun names, always positive.
 */

/** One recent game as the badges need it: the civ played and the opening detected (null when unknown). */
export type StyleGame = {
  civilization: string;
  opening: OpeningKey | null;
  /** Light army at 7:00 then a real one at 10:00 (see setupThenStrike); undefined when the summary could not be read. */
  setup?: boolean;
  /** Where the game comes from, to count it once in the player's collection (optional in tests). */
  gameId?: number;
  account?: number;
  startedAt?: string;
};

export type StyleBadge = {
  key: string;
  name: string;
  /** How to earn it, shown on badges not earned yet. */
  rule: string;
  earned: boolean;
  /** Why it is earned, or how far the player is: "9 de tes 20 dernières parties". */
  detail: string;
  /** 0 to 1, progress toward the rule. */
  progress: number;
};

/** Civs with heavy cavalry from the Feudal Age (Martin's list, to adjust with him). */
export const CAV_CIVS = new Set(["french", "jeanne_darc", "jin_dynasty", "knights_templar"]);
/** Civs that raise cattle (Martin, 05/12: not the Golden Horde). */
export const COW_CIVS = new Set(["malians", "scots"]);

/** How many recent games the badges read, and the smallest sample that can earn one. */
export const STYLE_WINDOW = 20;
export const MIN_GAMES = 5;

type Rule = {
  key: string;
  name: string;
  rule: string;
  /** Share needed among the games that count. */
  share: number;
  /** Does this game count toward the badge? */
  hit: (g: StyleGame) => boolean;
  /** Only games where an opening was detected count (openings), or every game (civs). */
  onOpenings: boolean;
  /** The games the badge can be read on, when it is neither the openings nor every game. */
  pool?: (g: StyleGame) => boolean;
};

const RULES: Rule[] = lz(() => ([
  {
    key: "boomer",
    name: "2 TC Boomer",
    rule: tl("Un deuxième centre-ville tôt dans 40 % de tes parties", "An early second Town Center in 40% of your games"),
    share: 0.4,
    hit: (g) => g.opening === "boom",
    onOpenings: true,
  },
  {
    key: "fast_castle",
    name: "Fast Castle Enjoyer",
    rule: tl("Le Château rapide ou semi-rapide dans 40 % de tes parties", "Fast or semi-fast Castle Age in 40% of your games"),
    share: 0.4,
    hit: (g) => g.opening === "fast_castle" || g.opening === "semi_fast_castle",
    onOpenings: true,
  },
  {
    key: "rusher",
    name: "Rush Enjoyer",
    rule: tl("Un rush à l'Âge sombre, au Féodal ou des tours dans 40 % de tes parties", "A Dark Age rush, Feudal rush or towers in 40% of your games"),
    share: 0.4,
    hit: (g) => g.opening === "dark_rush" || g.opening === "feudal_rush" || g.opening === "towers",
    onOpenings: true,
  },
  {
    key: "setup",
    name: "Setup & Strike",
    rule: tl("Tu t'installes avec 6 unités militaires ou moins à 7:00, puis tu en as 15 ou plus à 10:00, dans 40 % de tes parties", "You set up with 6 military units or fewer at 7:00, then have 15 or more at 10:00, in 40% of your games"),
    share: 0.4,
    hit: (g) => g.setup === true,
    onOpenings: false,
    pool: (g) => g.setup !== undefined,
  },
  {
    key: "cav",
    name: "Cav Enjoyer",
    rule: tl("Une civ à cavalerie lourde dès le Féodal (Français, Jeanne d'Arc, Jin, Templiers) dans 60 % de tes parties", "A heavy-cavalry civ from Feudal Age (French, Joan of Arc, Jin, Templars) in 60% of your games"),
    share: 0.6,
    hit: (g) => CAV_CIVS.has(g.civilization),
    onOpenings: false,
  },
  {
    key: "cow",
    name: "Cow Enjoyer",
    rule: tl("Une civ à bétail (Maliens, Écossais) dans 40 % de tes parties", "A livestock civ (Malians, Scots) in 40% of your games"),
    share: 0.4,
    hit: (g) => COW_CIVS.has(g.civilization),
    onOpenings: false,
  },
]));

/** Every style badge, earned or not, from the most recent games (most recent first). */
export function styleBadges(games: StyleGame[]): StyleBadge[] {
  const recent = games.slice(0, STYLE_WINDOW);
  const withOpening = recent.filter((g) => g.opening !== null);
  const badges = RULES.map((r): StyleBadge => {
    const pool = r.pool ? recent.filter(r.pool) : r.onOpenings ? withOpening : recent;
    const hits = pool.filter(r.hit).length;
    const needed = Math.max(1, Math.ceil(r.share * Math.max(pool.length, MIN_GAMES)));
    const earned = pool.length >= MIN_GAMES && hits >= needed;
    const what = r.onOpenings || r.pool ? tl("parties analysées", "analyzed games") : tl("dernières parties", "latest games");
    return {
      key: r.key,
      name: r.name,
      rule: r.rule,
      earned,
      detail: pool.length ? tl(`${hits} de tes ${pool.length} ${what}`, `${hits} of your ${pool.length} ${what}`) : tl("Pas encore de partie analysée", "No analyzed game yet"),
      progress: Math.min(1, hits / needed),
    };
  });

  // One trick: a single civ in most recent games.
  const byCiv = new Map<string, number>();
  for (const g of recent) byCiv.set(g.civilization, (byCiv.get(g.civilization) ?? 0) + 1);
  const [civ, n] = [...byCiv].sort((a, b) => b[1] - a[1])[0] ?? ["", 0];
  const needed = Math.ceil(0.7 * Math.max(recent.length, MIN_GAMES));
  badges.push({
    key: "one_trick",
    name: "One Trick",
    rule: tl("La même civ dans 70 % de tes parties", "The same civ in 70% of your games"),
    earned: recent.length >= MIN_GAMES && n >= needed,
    detail: civ ? tl(`${n} de tes ${recent.length} dernières parties avec la même civ`, `${n} of your last ${recent.length} games with the same civ`) : tl("Pas encore de partie", "No game yet"),
    progress: Math.min(1, n / needed),
  });
  return badges;
}

/** The civ behind the One Trick badge, for its label. */
export function mainCiv(games: StyleGame[]): string | null {
  const byCiv = new Map<string, number>();
  for (const g of games.slice(0, STYLE_WINDOW)) byCiv.set(g.civilization, (byCiv.get(g.civilization) ?? 0) + 1);
  return [...byCiv].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
}

/**
 * Style badges with tiers (Martin, 05/12): like the masteries, every game in the style counts toward
 * Bronze, Silver… Conqueror, and a tier reached stays. Openings are counted on the analysed games kept
 * in the 1DIFF account; civ families on every game of those civs (aoe4world counts).
 */
export const TIERED_STYLES = ["boomer", "fast_castle", "rusher", "setup", "cav", "cow"] as const;
export type TieredStyleKey = (typeof TIERED_STYLES)[number];
export const STYLE_LADDER = MASTERY_LADDER;
/** Badges counted from the civ played (every game), the others from the opening (analysed games). */
export const CIV_FAMILY: Partial<Record<TieredStyleKey, Set<string>>> = { cav: CAV_CIVS, cow: COW_CIVS };

export type TieredStyle = TierProgress & {
  key: TieredStyleKey;
  name: string;
  /** What counts: "Une partie avec un deuxième centre-ville tôt". */
  unit: string;
  /** The style of the moment still matches (the old rule on the last games). */
  active: boolean;
};

const UNITS: Record<TieredStyleKey, string> = lz(() => ({
  boomer: tl("partie avec un deuxième centre-ville tôt", "game with an early second Town Center"),
  fast_castle: tl("partie en Château rapide ou semi-rapide", "game with a fast or semi-fast Castle Age"),
  rusher: tl("partie avec un rush ou des tours", "game with a rush or towers"),
  setup: tl("partie où tu t'installes (6 unités militaires ou moins à 7:00) puis tu frappes (15 ou plus à 10:00)", "game where you set up (6 military units or fewer at 7:00) then strike (15 or more at 10:00)"),
  cav: tl("partie avec une civ à cavalerie lourde (Français, Jeanne d'Arc, Jin, Templiers)", "game with a heavy-cavalry civ (French, Joan of Arc, Jin, Templars)"),
  cow: tl("partie avec une civ à bétail (Maliens, Écossais)", "game with a livestock civ (Malians, Scots)"),
}));

/** Does this recent game count toward a tiered style badge? */
export function styleHit(key: TieredStyleKey, g: StyleGame): boolean {
  return RULES.find((r) => r.key === key)!.hit(g);
}

/** Tiered style badges from their counts, with whether the style is still the one of the moment. */
export function tieredStyles(counts: Map<string, number>, recent: StyleGame[]): TieredStyle[] {
  const now = styleBadges(recent);
  return TIERED_STYLES.map((key) => ({
    ...tierFor(STYLE_LADDER, counts.get(key) ?? 0),
    key,
    name: RULES.find((r) => r.key === key)!.name,
    unit: UNITS[key],
    active: now.find((b) => b.key === key)?.earned ?? false,
  }));
}

/** Games of each civ family, from the per-civ counts. */
export function familyCounts(civCounts: Map<string, number>): Map<string, number> {
  const out = new Map<string, number>();
  for (const [key, civs] of Object.entries(CIV_FAMILY)) {
    let n = 0;
    for (const civ of civs) n += civCounts.get(civ) ?? 0;
    out.set(key, n);
  }
  return out;
}
