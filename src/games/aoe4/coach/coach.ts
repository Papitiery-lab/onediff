import { tl, lz } from "@/i18n/analysis-lang";
import type { AccountGame } from "@/games/aoe4/aoe4world/accounts";
import { THRESHOLDS, type GameFacts } from "@/games/aoe4/analysis/aoe4";
import { RANK_GROUP_LABEL, rankGroup } from "@/games/aoe4/analysis/age-benchmark";
import { LOWER_IS_BETTER, winnersRange, type MarkKey, type Range } from "@/games/aoe4/analysis/rank-marks";

/**
 * The coach: a player's level from their recent games, weekly goals built on their weak
 * spots, civilization challenges and streaks. Everything is computed from the game history,
 * so nothing has to be stored. Rule-based, so every line can be explained.
 */

export type FactsById = Map<number, GameFacts>;

export type Axis = {
  /** v15, income10, vLost20 and bank (with a rank) are read against the winners of the player's rank; villagers and bank without. */
  key: "v15" | "income10" | "vLost20" | "bank" | "trade" | "villagers";
  label: string;
  /** Player's average, in the unit of the axis. */
  value: number;
  display: string;
  /**
   * 0 (to work on) to 100 (excellent). Against the winners of the same mode and rank when the games
   * have a rank: 25 = like the weaker winners (p25), 50 = their median, 75 = the stronger ones (p75).
   */
  score: number;
  games: number;
  /** Median of the winners of the player's rank, averaged over the games (rank axes only). */
  ref?: number;
};

export type Assessment = {
  games: number;
  wins: number;
  winRate: number | null;
  /** Average rating (or MMR) over the games, when aoe4world gives one. */
  rating: number | null;
  ratingChange: number;
  level: string | null;
  topCivs: { civilization: string; games: number; wins: number }[];
  axes: Axis[];
};

export type Goal = {
  key: string;
  title: string;
  detail: string;
  target: number;
  progress: number;
  done: boolean;
  /** Games of the week, oldest first: true = goal met in that game (skill goals only). */
  results?: boolean[];
  /** The measure over the recent games, oldest first, with the line to stay under or above. */
  curve?: { values: number[]; limit: number; better: "lower" | "higher"; unit: string };
};

/** Something that went wrong in a game, checked on each of the last losses. */
type Defect = {
  key: "villagers" | "bank" | "trade" | "castle" | "feudal";
  /** The measure in a game, or null when the game says nothing about it. */
  measure: (f: GameFacts) => number | null;
  limit: number;
  better: "lower" | "higher";
  unit: string;
  title: string;
  detail: string;
};

const DEFECTS: Defect[] = lz(() => ([
  {
    key: "villagers",
    measure: (f) => gap(f),
    limit: THRESHOLDS.villagerGap,
    better: "lower",
    unit: "s",
    title: tl("Aucune coupure de villageois", "No villager production gaps"),
    detail: tl(`Pas plus de ${THRESHOLDS.villagerGap} s sans lancer de villageois avant le Château.`, `No more than ${THRESHOLDS.villagerGap} s without queuing a villager before Castle Age.`),
  },
  {
    key: "trade",
    measure: (f) => (f.kills + f.losses > 0 ? Math.round((100 * f.kills) / Math.max(1, f.losses)) / 100 : null),
    limit: 1,
    better: "higher",
    unit: "",
    title: tl("Gagner tes combats", "Win your fights"),
    detail: tl("Tuer plus d'unités que tu n'en perds : se battre sous tes tours, avec les bonnes unités.", "Kill more units than you lose: fight under your towers, with the right units."),
  },
  {
    key: "bank",
    measure: (f) => f.averageBank,
    limit: THRESHOLDS.bankHigh,
    better: "lower",
    unit: "",
    title: tl("Dépenser tes ressources", "Spend your resources"),
    detail: tl(`Moins de ${THRESHOLDS.bankHigh} ressources qui dorment en moyenne : plus de bâtiments de production, d'unités, de technologies.`, `Fewer than ${THRESHOLDS.bankHigh} idle resources on average: more production buildings, units and technologies.`),
  },
  {
    key: "castle",
    measure: (f) => f.castleAt,
    limit: THRESHOLDS.castleSlow,
    better: "lower",
    unit: "time",
    title: tl(`Château avant ${mmss(THRESHOLDS.castleSlow)}`, `Castle Age before ${mmss(THRESHOLDS.castleSlow)}`),
    detail: tl("Le Château débloque les unités qui décident des parties.", "Castle Age unlocks the units that decide games."),
  },
  {
    key: "feudal",
    measure: (f) => f.feudalAt,
    limit: THRESHOLDS.feudalSlow,
    better: "lower",
    unit: "time",
    title: tl(`Féodal avant ${mmss(THRESHOLDS.feudalSlow)}`, `Feudal Age before ${mmss(THRESHOLDS.feudalSlow)}`),
    detail: tl("Un Féodal tardif laisse l'adversaire prendre la carte.", "A late Feudal Age lets the opponent take the map."),
  },
]));

const failed = (d: Defect, f: GameFacts) => {
  const v = d.measure(f);
  return v !== null && (d.better === "lower" ? v > d.limit : v < d.limit);
};

/**
 * What comes back the most in the last losses (Martin, 06/12): each defect with the number of
 * losses where it showed, most frequent first. Only defects seen in at least 2 losses.
 */
export function recurringDefects(losses: GameFacts[]): { key: Defect["key"]; count: number; of: number }[] {
  return DEFECTS.map((d) => ({ key: d.key, count: losses.filter((f) => failed(d, f)).length, of: losses.length }))
    .filter((x) => x.count >= 2)
    .sort((a, b) => b.count - a.count);
}

export type Streaks = { current: number; currentKind: "win" | "loss" | null; bestWin: number };
export type CivChallenge = { civilization: string; games: number; next: number; previous: number };

function mmss(s: number) {
  return `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}`;
}
const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)));

/** Score from 0 to 100: 100 at or past `best`, 0 at or past `worst` (either direction). */
const scale = (v: number, best: number, worst: number) => clamp(((worst - v) / (worst - best)) * 100);

/** League from the rating, on the same bands as the rest of the site (age-benchmark.ts rankGroup). */
export function levelFor(rating: number | null): string | null {
  const g = rankGroup(rating);
  return g ? RANK_GROUP_LABEL[g] : null;
}

function gap(f: GameFacts) {
  return f.longestVillagerGap ? f.longestVillagerGap.to - f.longestVillagerGap.from : null;
}

/**
 * Where a value sits among the winners of a rank: 25 at their p25, 50 at the median, 75 at p75,
 * extended in a straight line beyond (0 to 100). Lower-is-better measures are read the other way.
 */
export function rankPosition(v: number, r: Range, lowerIsBetter: boolean): number {
  const [x, p25, med, p75] = lowerIsBetter ? [-v, -r.p75, -r.med, -r.p25] : [v, r.p25, r.med, r.p75];
  const lo = Math.max(med - p25, 1);
  const hi = Math.max(p75 - med, 1);
  if (x <= p25) return clamp(25 - (25 * (p25 - x)) / lo);
  if (x <= med) return clamp(25 + (25 * (x - p25)) / lo);
  if (x <= p75) return clamp(50 + (25 * (x - med)) / hi);
  return clamp(75 + (25 * (x - p75)) / hi);
}

/** The measures read against the winners of the rank, in the order shown (APM left out: not something to "work on"). */
const RANK_AXES: { key: Extract<MarkKey, "v15" | "income10" | "bank" | "vLost20">; label: () => string; display: (v: number, ref: number) => string }[] = [
  { key: "v15", label: () => tl("Villageois à 15:00", "Villagers at 15:00"), display: (v, ref) => tl(`${Math.round(v)} (gagnants de ton rang : ${Math.round(ref)})`, `${Math.round(v)} (winners at your rank: ${Math.round(ref)})`) },
  { key: "income10", label: () => tl("Revenu à 10:00", "Income at 10:00"), display: (v, ref) => tl(`${Math.round(v)}/min (gagnants de ton rang : ${Math.round(ref)})`, `${Math.round(v)}/min (winners at your rank: ${Math.round(ref)})`) },
  { key: "bank", label: () => tl("Ressources dépensées", "Resources spent"), display: (v, ref) => tl(`${Math.round(v)} en réserve (gagnants de ton rang : ${Math.round(ref)})`, `${Math.round(v)} banked (winners at your rank: ${Math.round(ref)})`) },
  { key: "vLost20", label: () => tl("Villageois protégés", "Villagers kept alive"), display: (v, ref) => tl(`${v.toFixed(1).replace(".", ",")} perdus avant 20:00 (gagnants de ton rang : ${ref.toFixed(1).replace(".", ",")})`, `${v.toFixed(1)} lost before 20:00 (winners at your rank: ${ref.toFixed(1)})`) },
];
/** Under this many games, an axis says little: left out. */
const MIN_AXIS_GAMES = 2;

/**
 * The player's skills over their recent games. With a rank (ranked games), each measure is read
 * against the winners of the same mode and rank (08/12 audit), because a fixed scale judged every
 * rank the same way (Martin, 14/12: "toujours la production de villageois"). The Feudal timing is
 * no longer an axis: in the audit it hardly tells winners from losers.
 */
export function axesFrom(facts: GameFacts[]): Axis[] {
  const T = THRESHOLDS;
  const out: Axis[] = [];
  const ranked = facts.filter((f) => f.rank);
  if (ranked.length) {
    for (const ax of RANK_AXES) {
      const rows = ranked.flatMap((f) => {
        const v = f.rank!.marks[ax.key];
        const r = winnersRange(f.rank!.kind, f.rank!.bracket, ax.key);
        return v === undefined || !r ? [] : [{ v, r }];
      });
      if (rows.length < MIN_AXIS_GAMES) continue;
      const value = avg(rows.map((x) => x.v))!;
      const ref = avg(rows.map((x) => x.r.med))!;
      out.push({ key: ax.key, label: ax.label(), value, display: ax.display(value, ref), score: clamp(avg(rows.map((x) => rankPosition(x.v, x.r, LOWER_IS_BETTER[ax.key])))!), games: rows.length, ref });
    }
  } else {
    const gaps = facts.map(gap).filter((g): g is number => g !== null);
    const g = avg(gaps);
    if (g !== null)
      out.push({ key: "villagers", label: tl("Production de villageois", "Villager production"), value: g, display: tl(`${Math.round(g)} s de coupure max`, `${Math.round(g)} s max gap`), score: scale(g, 20, T.villagerGap * 2), games: gaps.length });
    const banks = facts.map((x) => x.averageBank).filter((b): b is number => b !== null);
    const b = avg(banks);
    if (b !== null)
      out.push({ key: "bank", label: tl("Ressources dépensées", "Resources spent"), value: b, display: tl(`${Math.round(b)} en réserve (pondérée selon l'âge)`, `${Math.round(b)} banked (weighted by age)`), score: scale(b, T.bankLow - 200, T.bankHigh + 500), games: banks.length });
  }
  const fights = facts.filter((x) => x.kills + x.losses > 0);
  if (fights.length >= MIN_AXIS_GAMES) {
    const ratio = fights.reduce((s, x) => s + x.kills, 0) / Math.max(1, fights.reduce((s, x) => s + x.losses, 0));
    out.push({ key: "trade", label: "Combats", value: ratio, display: tl(`${ratio.toFixed(2).replace(".", ",")} tué pour 1 perdu`, `${ratio.toFixed(2).replace(".", ",")} killed per 1 lost`), score: scale(ratio, 1.5, 0.5), games: fights.length });
  }
  return out;
}

export function assess(games: AccountGame[], facts: FactsById): Assessment {
  const decided = games.filter((g) => g.me?.result === "win" || g.me?.result === "loss");
  const wins = decided.filter((g) => g.me!.result === "win").length;
  const ratings = games.map((g) => g.me?.rating ?? g.me?.mmr).filter((r): r is number => typeof r === "number");
  const rating = avg(ratings);
  const ratingChange = games.reduce((s, g) => s + (g.me?.rating_diff ?? 0), 0);

  const civs = new Map<string, { civilization: string; games: number; wins: number }>();
  for (const g of games) {
    if (!g.me) continue;
    const c = civs.get(g.me.civilization) ?? { civilization: g.me.civilization, games: 0, wins: 0 };
    c.games++;
    if (g.me.result === "win") c.wins++;
    civs.set(c.civilization, c);
  }

  const known = games.map((g) => facts.get(g.game.game_id)).filter((f): f is GameFacts => !!f);
  return {
    games: games.length,
    wins,
    winRate: decided.length ? Math.round((1000 * wins) / decided.length) / 10 : null,
    rating: rating === null ? null : Math.round(rating),
    ratingChange,
    level: levelFor(rating),
    topCivs: [...civs.values()].sort((a, b) => b.games - a.games).slice(0, 3),
    axes: axesFrom(known),
  };
}

/** Monday 00:00 of the week holding `now`, in Paris time. */
export function weekStart(now: Date): Date {
  const paris = new Date(now.toLocaleString("en-US", { timeZone: "Europe/Paris" }));
  const offset = paris.getTime() - now.getTime();
  const day = (paris.getDay() + 6) % 7;
  const monday = new Date(paris);
  monday.setHours(0, 0, 0, 0);
  monday.setDate(paris.getDate() - day);
  return new Date(monday.getTime() - offset);
}

const GOAL_GAMES = 5;

/**
 * Three goals for the week. With the last losses: the two faults that came back the most in them,
 * each followed game by game this week, with its curve over the recent games. Without them: the
 * two weakest skills. Then a civilization challenge or a volume goal.
 */
export function weeklyGoals(
  base: Assessment,
  week: AccountGame[],
  facts: FactsById,
  challenge: CivChallenge | null,
  losses: AccountGame[] = [],
  recent: AccountGame[] = [],
): Goal[] {
  const weekFacts = week.map((g) => facts.get(g.game.game_id)).filter((f): f is GameFacts => !!f);
  const goals: Goal[] = [];
  const lossFacts = losses.map((g) => facts.get(g.game.game_id)).filter((f): f is GameFacts => !!f);
  // The week's games and the recent ones, oldest first, for the tracking and the curve.
  const weekOldest = [...weekFacts].reverse();
  const recentOldest = recent.map((g) => facts.get(g.game.game_id)).filter((f): f is GameFacts => !!f).reverse();
  for (const r of recurringDefects(lossFacts).slice(0, 2)) {
    const d = DEFECTS.find((x) => x.key === r.key)!;
    const results = weekOldest.filter((f) => d.measure(f) !== null).map((f) => !failed(d, f));
    const n = results.filter(Boolean).length;
    goals.push({
      key: d.key,
      title: d.title,
      detail: tl(`${d.detail} Revenu dans ${r.count} de tes ${r.of} dernières défaites.`, `${d.detail} Income in ${r.count} of your last ${r.of} defeats.`),
      target: GOAL_GAMES,
      progress: Math.min(n, GOAL_GAMES),
      done: n >= GOAL_GAMES,
      results,
      curve: { values: recentOldest.map(d.measure).filter((v): v is number => v !== null), limit: d.limit, better: d.better, unit: d.unit },
    });
  }
  const weakest = [...base.axes]
    .sort((a, b) => a.score - b.score)
    .filter((a) => a.score < 85 && !goals.some((g) => g.key === a.key))
    .slice(0, Math.max(0, 2 - goals.length));

  for (const axis of weakest) {
    const marked = weekFacts.filter((f) => f.rank);
    if (axis.key === "v15" && axis.ref !== undefined) {
      const target = Math.round(axis.ref);
      const n = marked.filter((f) => (f.rank!.marks.v15 ?? -1) >= target).length;
      goals.push({ key: "v15", title: tl(`${target} villageois à 15:00`, `${target} villagers at 15:00`), detail: tl(`La médiane des gagnants de ton rang, dans ${GOAL_GAMES} parties. Ta moyenne : ${Math.round(axis.value)}.`, `The median of the winners at your rank, in ${GOAL_GAMES} games. Your average: ${Math.round(axis.value)}.`), target: GOAL_GAMES, progress: Math.min(n, GOAL_GAMES), done: n >= GOAL_GAMES });
    } else if (axis.key === "income10" && axis.ref !== undefined) {
      const target = Math.round(axis.ref / 10) * 10;
      const n = marked.filter((f) => (f.rank!.marks.income10 ?? -1) >= target).length;
      goals.push({ key: "income10", title: tl(`${target} ressources/min à 10:00`, `${target} resources/min at 10:00`), detail: tl(`Le revenu médian des gagnants de ton rang, dans ${GOAL_GAMES} parties. Ta moyenne : ${Math.round(axis.value)}.`, `The median income of the winners at your rank, in ${GOAL_GAMES} games. Your average: ${Math.round(axis.value)}.`), target: GOAL_GAMES, progress: Math.min(n, GOAL_GAMES), done: n >= GOAL_GAMES });
    } else if (axis.key === "vLost20" && axis.ref !== undefined) {
      const target = Math.max(0, Math.round(axis.ref));
      const n = marked.filter((f) => f.rank!.marks.vLost20 !== undefined && f.rank!.marks.vLost20 <= target).length;
      goals.push({ key: "vLost20", title: tl(`Au plus ${target} villageois perdus avant 20:00`, `At most ${target} villagers lost before 20:00`), detail: tl(`Comme la moitié des gagnants de ton rang, dans ${GOAL_GAMES} parties. Ta moyenne : ${axis.value.toFixed(1).replace(".", ",")}.`, `Like half the winners at your rank, in ${GOAL_GAMES} games. Your average: ${axis.value.toFixed(1)}.`), target: GOAL_GAMES, progress: Math.min(n, GOAL_GAMES), done: n >= GOAL_GAMES });
    } else if (axis.key === "villagers") {
      const n = weekFacts.filter((f) => (gap(f) ?? Infinity) <= THRESHOLDS.villagerGap).length;
      goals.push({ key: "villagers", title: tl("Aucune coupure de villageois", "No villager production gaps"), detail: tl(`Pas plus de ${THRESHOLDS.villagerGap} s sans lancer de villageois avant le Château, dans ${GOAL_GAMES} parties.`, `No more than ${THRESHOLDS.villagerGap} s without queuing a villager before Castle Age, in ${GOAL_GAMES} games.`), target: GOAL_GAMES, progress: Math.min(n, GOAL_GAMES), done: n >= GOAL_GAMES });
    } else if (axis.key === "bank") {
      const target = Math.max(THRESHOLDS.bankLow, Math.round((axis.value * 0.8) / 50) * 50);
      const n = weekFacts.filter((f) => f.averageBank !== null && f.averageBank <= target).length;
      goals.push({ key: "bank", title: tl(`Moins de ${target} ressources en réserve`, `Fewer than ${target} resources banked`), detail: tl(`En moyenne sur la partie, dans ${GOAL_GAMES} parties. Aujourd'hui : ${Math.round(axis.value)}.`, `On average over the game, in ${GOAL_GAMES} games. Today: ${Math.round(axis.value)}.`), target: GOAL_GAMES, progress: Math.min(n, GOAL_GAMES), done: n >= GOAL_GAMES });
    } else if (axis.key === "trade") {
      const n = weekFacts.filter((f) => f.kills > f.losses).length;
      goals.push({ key: "trade", title: tl("Gagner tes combats", "Win your fights"), detail: tl(`Tue plus d'unités que tu n'en perds. Objectif : ${GOAL_GAMES} parties cette semaine.`, `Kill more units than you lose. Goal: ${GOAL_GAMES} games this week.`), target: GOAL_GAMES, progress: Math.min(n, GOAL_GAMES), done: n >= GOAL_GAMES });
    }
  }

  if (challenge) {
    goals.push({
      key: "civ",
      title: tl(`${challenge.next} parties en ${challenge.civilization}`, `${challenge.next} games in ${challenge.civilization}`),
      detail: tl(`Défi de civilisation, palier suivant après ${challenge.previous || tl("le début", "the start")}.`, `Civilization challenge, next tier after ${challenge.previous || tl("le début", "the start")}.`),
      target: challenge.next,
      progress: Math.min(challenge.games, challenge.next),
      done: challenge.games >= challenge.next,
    });
  }
  const volume = 10;
  if (goals.length < 3)
    goals.push({ key: "volume", title: tl(`${volume} parties cette semaine`, `${volume} games this week`), detail: tl("La régularité fait progresser plus vite que les grosses sessions.", "Consistency makes you improve faster than big sessions."), target: volume, progress: Math.min(week.length, volume), done: week.length >= volume });
  return goals.slice(0, 3);
}

const MILESTONES = [10, 15, 25, 50, 100];

/** Next milestone (10, 15, 25…) for the most played civilization. */
export function civChallenge(history: AccountGame[]): CivChallenge | null {
  const counts = new Map<string, number>();
  for (const g of history) if (g.me) counts.set(g.me.civilization, (counts.get(g.me.civilization) ?? 0) + 1);
  const top = [...counts.entries()].sort((a, b) => b[1] - a[1])[0];
  if (!top) return null;
  const next = MILESTONES.find((m) => m > top[1]);
  if (!next) return null;
  const previous = [...MILESTONES].reverse().find((m) => m <= top[1]) ?? 0;
  return { civilization: top[0], games: top[1], next, previous };
}

/** Streaks over the history, newest game first. */
export function streaks(history: AccountGame[]): Streaks {
  const results = history.map((g) => g.me?.result).filter((r): r is "win" | "loss" => r === "win" || r === "loss");
  let current = 0;
  for (const r of results) {
    if (r !== results[0]) break;
    current++;
  }
  let bestWin = 0;
  let run = 0;
  for (const r of results) {
    run = r === "win" ? run + 1 : 0;
    bestWin = Math.max(bestWin, run);
  }
  return { current, currentKind: results[0] ?? null, bestWin };
}

/** One encouraging sentence from the coach, picked by rules. */
export function coachLine(a: Assessment, s: Streaks, goals: Goal[]): string {
  const best = [...a.axes].sort((x, y) => y.score - x.score)[0];
  const weak = [...a.axes].sort((x, y) => x.score - y.score)[0];
  const done = goals.filter((g) => g.done).length;
  if (s.currentKind === "win" && s.current >= 3) return tl(`${s.current} victoires d'affilée : garde le même plan de jeu, il marche.`, `${s.current} wins in a row: keep the same game plan, it works.`);
  if (s.currentKind === "loss" && s.current >= 3) return tl(`${s.current} défaites de suite : fais une pause, puis concentre-toi sur un seul objectif, ${weak ? weak.label.toLowerCase() : tl("ton ouverture", "your opening")}.`, `${s.current} losses in a row: take a break, then focus on a single goal, ${weak ? weak.label.toLowerCase() : tl("ton ouverture", "your opening")}.`);
  if (done === goals.length && goals.length) return tl("Tous tes objectifs de la semaine sont remplis. Bravo, on monte la barre la semaine prochaine.", "All your goals for the week are done. Well played, we raise the bar next week.");
  if (best && weak && best !== weak) {
    // Against the winners of the rank when the axes have one; a "strength" only when it is at least their median.
    const vs = a.axes.some((x) => x.ref !== undefined);
    const lead = vs ? tl("Face aux gagnants de ton rang, ", "Against the winners at your rank, ") : "";
    const cap = (t: string) => (lead ? t : t.charAt(0).toUpperCase() + t.slice(1));
    if (best.score >= 50)
      return cap(tl(`${lead}ton point fort : ${best.label.toLowerCase()}. Le plus rentable à travailler : ${weak.label.toLowerCase()}.`, `${lead}your strength: ${best.label.toLowerCase()}. Most worthwhile to work on: ${weak.label.toLowerCase()}.`));
    return cap(tl(`${lead}le plus rentable à travailler : ${weak.label.toLowerCase()}.`, `${lead}most worthwhile to work on: ${weak.label.toLowerCase()}.`));
  }
  return tl("Joue quelques parties classées : le bilan se précise à chaque partie.", "Play a few ranked games: the picture gets sharper with every game.");
}
