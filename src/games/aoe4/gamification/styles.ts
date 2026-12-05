import type { OpeningKey } from "@/games/aoe4/analysis/insights";

/**
 * Style badges for AoE IV (validated by Martin, 05/12/2026): read on the last games, so they follow
 * the player's style and can be lost when it changes. Fun names, always positive.
 */

/** One recent game as the badges need it: the civ played and the opening detected (null when unknown). */
export type StyleGame = { civilization: string; opening: OpeningKey | null };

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
/** Civs that raise cattle. */
export const COW_CIVS = new Set(["malians", "scots", "golden_horde"]);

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
};

const RULES: Rule[] = [
  {
    key: "boomer",
    name: "2 TC Boomer",
    rule: "Un deuxième centre-ville tôt dans 40 % de tes parties",
    share: 0.4,
    hit: (g) => g.opening === "boom",
    onOpenings: true,
  },
  {
    key: "fast_castle",
    name: "Fast Castle Enjoyer",
    rule: "Le Château rapide ou semi-rapide dans 40 % de tes parties",
    share: 0.4,
    hit: (g) => g.opening === "fast_castle" || g.opening === "semi_fast_castle",
    onOpenings: true,
  },
  {
    key: "rusher",
    name: "Rush Enjoyer",
    rule: "Un rush à l'Âge sombre, au Féodal ou des tours dans 40 % de tes parties",
    share: 0.4,
    hit: (g) => g.opening === "dark_rush" || g.opening === "feudal_rush" || g.opening === "towers",
    onOpenings: true,
  },
  {
    key: "cav",
    name: "Cav Enjoyer",
    rule: "Une civ à cavalerie lourde dès le Féodal (Français, Jeanne d'Arc, Jin, Templiers) dans 60 % de tes parties",
    share: 0.6,
    hit: (g) => CAV_CIVS.has(g.civilization),
    onOpenings: false,
  },
  {
    key: "cow",
    name: "Cow Enjoyer",
    rule: "Une civ à bétail (Maliens, Écossais, Horde d'or) dans 40 % de tes parties",
    share: 0.4,
    hit: (g) => COW_CIVS.has(g.civilization),
    onOpenings: false,
  },
];

/** Every style badge, earned or not, from the most recent games (most recent first). */
export function styleBadges(games: StyleGame[]): StyleBadge[] {
  const recent = games.slice(0, STYLE_WINDOW);
  const withOpening = recent.filter((g) => g.opening !== null);
  const badges = RULES.map((r): StyleBadge => {
    const pool = r.onOpenings ? withOpening : recent;
    const hits = pool.filter(r.hit).length;
    const needed = Math.max(1, Math.ceil(r.share * Math.max(pool.length, MIN_GAMES)));
    const earned = pool.length >= MIN_GAMES && hits >= needed;
    const what = r.onOpenings ? "parties analysées" : "dernières parties";
    return {
      key: r.key,
      name: r.name,
      rule: r.rule,
      earned,
      detail: pool.length ? `${hits} de tes ${pool.length} ${what}` : "Pas encore de partie analysée",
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
    rule: "La même civ dans 70 % de tes parties",
    earned: recent.length >= MIN_GAMES && n >= needed,
    detail: civ ? `${n} de tes ${recent.length} dernières parties avec la même civ` : "Pas encore de partie",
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
