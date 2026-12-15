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
  /** The stronger winners' mark (p75, or p25 when lower is better), averaged the same way. */
  refHigh?: number;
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
      const refHigh = avg(rows.map((x) => (LOWER_IS_BETTER[ax.key] ? x.r.p25 : x.r.p75)))!;
      out.push({ key: ax.key, label: ax.label(), value, display: ax.display(value, ref), score: clamp(avg(rows.map((x) => rankPosition(x.v, x.r, LOWER_IS_BETTER[ax.key])))!), games: rows.length, ref, refHigh });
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

/** A skill goal is met when this many games of the week reach the target (Martin, 14/12: not 5 out of 5). */
export const GOAL_HITS = 3;

type Candidate = {
  key: string;
  family: "eco" | "army";
  /** How far below the target the player is now: the largest comes first in its family. */
  need: number;
  measure: (f: GameFacts) => number | null;
  target: number;
  better: "lower" | "higher";
  unit: string;
  title: string;
  detail: string;
  /** Games of the week that meet it (GOAL_HITS by default). */
  hits?: number;
  /** Where it sits in the list of goals to pick. */
  group?: GoalGroup;
};

export type GoalGroup = "eco" | "safety" | "onediff" | "volume";

const median = (xs: number[]) => {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  return s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2;
};
const fr1 = (v: number) => (Math.round(v * 10) / 10).toString().replace(".", ",");

/**
 * The skill goals one could pick, by family (economy, army). The target is the median of the winners of the
 * player's rank and mode, a mark reached in about one game out of two; a player already past it aims at the
 * stronger winners (p75). Without a rank, the fixed thresholds of the analysis.
 */
function candidates(base: Assessment, recent: GameFacts[]): Candidate[] {
  const out: Candidate[] = [];
  const axis = (k: Axis["key"]) => base.axes.find((a) => a.key === k);
  const aim = (a: Axis) => (a.score >= 50 && a.refHigh !== undefined ? { target: a.refHigh, strong: true } : { target: a.ref!, strong: false });
  const whose = (strong: boolean) => (strong ? tl("Comme les meilleurs gagnants de ton rang", "Like the stronger winners at your rank") : tl("Comme la moitié des gagnants de ton rang", "Like half the winners at your rank"));
  const mark = (k: MarkKey) => (f: GameFacts) => f.rank?.marks[k] ?? null;

  const v15 = axis("v15");
  if (v15?.ref !== undefined) {
    const { target, strong } = aim(v15);
    const n = Math.round(target);
    out.push({ key: "v15", family: "eco", need: 50 - v15.score, measure: mark("v15"), target: n, better: "higher", unit: "", title: tl(`${n} villageois à 15:00`, `${n} villagers at 15:00`), detail: tl(`${whose(strong)}. Ta moyenne : ${Math.round(v15.value)}.`, `${whose(strong)}. Your average: ${Math.round(v15.value)}.`) });
  }
  const inc = axis("income10");
  if (inc?.ref !== undefined) {
    const { target, strong } = aim(inc);
    const n = Math.round(target / 10) * 10;
    out.push({ key: "income10", family: "eco", need: 50 - inc.score, measure: mark("income10"), target: n, better: "higher", unit: "", title: tl(`${n} ressources/min à 10:00`, `${n} resources/min at 10:00`), detail: tl(`${whose(strong)}. Ta moyenne : ${Math.round(inc.value)}.`, `${whose(strong)}. Your average: ${Math.round(inc.value)}.`) });
  }
  const bank = axis("bank");
  if (bank?.ref !== undefined) {
    const { target, strong } = aim(bank);
    const n = Math.max(100, Math.round(target / 50) * 50);
    out.push({ key: "bank", family: "eco", need: 50 - bank.score, measure: mark("bank"), target: n, better: "lower", unit: "", title: tl(`Moins de ${n} ressources en réserve`, `Fewer than ${n} resources banked`), detail: tl(`${whose(strong)}, en moyenne sur la partie. Ta moyenne : ${Math.round(bank.value)}.`, `${whose(strong)}, on average over the game. Your average: ${Math.round(bank.value)}.`) });
  } else if (bank) {
    const n = Math.max(THRESHOLDS.bankLow, Math.round((bank.value * 0.85) / 50) * 50);
    out.push({ key: "bank", family: "eco", need: 50 - bank.score, measure: (f) => f.averageBank, target: n, better: "lower", unit: "", title: tl(`Moins de ${n} ressources en réserve`, `Fewer than ${n} resources banked`), detail: tl(`En moyenne sur la partie. Ta moyenne : ${Math.round(bank.value)}.`, `On average over the game. Your average: ${Math.round(bank.value)}.`) });
  }
  const vil = axis("villagers");
  if (vil)
    out.push({ key: "villagers", family: "eco", need: 50 - vil.score, measure: gap, target: THRESHOLDS.villagerGap, better: "lower", unit: "s", title: tl("Aucune coupure de villageois", "No villager production gaps"), detail: tl(`Pas plus de ${THRESHOLDS.villagerGap} s sans lancer de villageois avant le Château.`, `No more than ${THRESHOLDS.villagerGap} s without queuing a villager before Castle Age.`) });

  const lost = axis("vLost20");
  if (lost?.ref !== undefined) {
    const { target, strong } = aim(lost);
    const n = Math.max(0, Math.round(target));
    out.push({ key: "vLost20", family: "army", need: 50 - lost.score, measure: mark("vLost20"), target: n, better: "lower", unit: "", title: n === 0 ? tl("Aucun villageois perdu avant 20:00", "No villager lost before 20:00") : tl(`Au plus ${n} villageois perdus avant 20:00`, `At most ${n} villagers lost before 20:00`), detail: tl(`${whose(strong)} : tours, cloche, armée près des ressources. Ta moyenne : ${fr1(lost.value)}.`, `${whose(strong)}: towers, the bell, the army near your resources. Your average: ${(Math.round(lost.value * 10) / 10).toString()}.`) });
  }
  // Pressure has no winners' mark: the target is the player's own median, one more, so it stays within reach.
  const pressures = recent.map((f) => f.extra?.pressure ?? null).filter((v): v is number => v !== null);
  const pm = median(pressures);
  if (pm !== null && pressures.length >= 3) {
    const n = Math.max(3, Math.ceil(pm) + 1);
    // Only when the villagers are already safe (or not measured): then the army goes to hurting the opponent.
    out.push({ key: "pressure", family: "army", need: lost?.ref !== undefined && lost.score < 50 ? -100 : 0, measure: (f) => f.extra?.pressure ?? null, target: n, better: "higher", unit: "", title: tl(`${n} villageois adverses tués ou bloqués`, `${n} enemy villagers killed or held back`), detail: tl(`Raids et pression : tués, ou empêchés de sortir de leur centre-ville. Ta médiane : ${fr1(pm)}.`, `Raids and pressure: killed, or kept from coming out of their town center. Your median: ${pm}.`) });
  }

  // Goals only picked by the player (Martin, 14/12, "à la sauce 1DIFF"): need far below, so the automatic choice never takes them.
  const PICK_ONLY = -1000;
  const values = (m: (f: GameFacts) => number | null | undefined) => recent.map(m).filter((v): v is number => typeof v === "number");
  const teamGames = recent.filter((f) => f.extra?.teamGame);

  const ratings = values((f) => f.extra?.rating);
  const rm = median(ratings);
  if (rm !== null && ratings.length >= 3) {
    const n = Math.min(95, Math.round(rm) + 5);
    out.push({ key: "rating", family: "eco", group: "onediff", need: PICK_ONLY, measure: (f) => f.extra?.rating ?? null, target: n, better: "higher", unit: "", title: tl(`Note 1DIFF de ${n} ou plus`, `1DIFF rating of ${n} or more`), detail: tl(`Ta note moyenne plus 5 points. Ta médiane : ${Math.round(rm)}.`, `Your usual rating plus 5 points. Your median: ${Math.round(rm)}.`) });
  }
  if (teamGames.length >= 3) {
    out.push({ key: "mvp", family: "army", group: "onediff", need: PICK_ONLY, hits: 2, measure: (f) => (f.extra?.teamGame && f.extra.mvp !== undefined ? (f.extra.mvp ? 1 : 0) : null), target: 1, better: "higher", unit: "", title: tl("MVP de ton équipe 2 fois", "Your team's MVP twice"), detail: tl("Le MVP 1DIFF : le plus d'impact (unités tuées, bâtiments, récolte) dans l'équipe gagnante. Parties en équipe seulement.", "The 1DIFF MVP: the most impact (units killed, buildings, gathering) in the winning team. Team games only.") });
    out.push({ key: "impactShare", family: "army", group: "onediff", need: PICK_ONLY, measure: (f) => (f.extra?.teamGame && typeof f.extra.impactShare === "number" ? Math.round(100 * f.extra.impactShare) : null), target: 35, better: "higher", unit: "%", title: tl("35 % de l'impact de ton équipe", "35% of your team's impact"), detail: tl("Ta part des points d'impact de l'équipe (tableau de fin de partie). Parties en équipe seulement.", "Your share of the team's impact points (end-of-game table). Team games only.") });
  }
  const feudals = recent.map((f) => f.feudalAt).filter((v): v is number => typeof v === "number");
  const fm = median(feudals);
  if (fm !== null && feudals.length >= 3) {
    const n = Math.max(150, Math.round(fm) - 15);
    const clock = (t: number) => `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`;
    out.push({ key: "feudal", family: "eco", group: "eco", need: PICK_ONLY, measure: (f) => f.feudalAt, target: n, better: "lower", unit: "time", title: tl(`Féodal avant ${clock(n)}`, `Feudal before ${clock(n)}`), detail: tl(`15 secondes de mieux que d'habitude. Ta médiane : ${clock(Math.round(fm))}.`, `15 seconds better than usual. Your median: ${clock(Math.round(fm))}.`) });
  }
  if (values((f) => f.extra?.idle).length >= 3)
    out.push({ key: "idle", family: "eco", group: "eco", need: PICK_ONLY, measure: (f) => f.extra?.idle ?? null, target: 10, better: "lower", unit: "%", title: tl("Centre-ville actif : moins de 10 % de temps mort", "Busy town center: under 10% idle time"), detail: tl("Le temps sans villageois en production, avant 10:00 ou ton 60e villageois.", "Time with no villager in production, before 10:00 or your 60th villager.") });
  if (values((f) => f.extra?.aggressor === undefined ? undefined : 1).length >= 3)
    out.push({ key: "aggressor", family: "army", group: "onediff", need: PICK_ONLY, hits: 2, measure: (f) => (f.extra?.aggressor === undefined ? null : f.extra.aggressor ? 1 : 0), target: 1, better: "higher", unit: "", title: tl("Le titre « L'agresseur » 2 fois", "The \"Aggressor\" title twice"), detail: tl("La plus forte pression de la partie avant 14:00 : villageois et bâtiments détruits, unités tuées, villageois empêchés de sortir.", "The strongest pressure of the game before 14:00: villagers and buildings destroyed, units killed, villagers kept from coming out.") });

  // Keeping villagers alive and spending what you gather (Martin, 14/12).
  if (values((f) => f.extra?.vLost10).length >= 3)
    out.push({ key: "vLost10", family: "army", group: "safety", need: PICK_ONLY, measure: (f) => f.extra?.vLost10 ?? null, target: 0, better: "lower", unit: "", title: tl("Aucun villageois perdu avant 10:00", "No villager lost before 10:00"), detail: tl("Tours, cloche et murets aux ressources : le début de partie sans perte.", "Towers, the bell and small walls at the resources: an opening with no losses.") });
  const lostAll = values((f) => f.extra?.vLost);
  const lm = median(lostAll);
  if (lm !== null && lostAll.length >= 3) {
    const n = Math.max(2, Math.floor(lm * 0.75));
    out.push({ key: "vLostGame", family: "army", group: "safety", need: PICK_ONLY, measure: (f) => f.extra?.vLost ?? null, target: n, better: "lower", unit: "", title: tl(`Au plus ${n} villageois perdus sur la partie`, `At most ${n} villagers lost in the game`), detail: tl(`Un quart de moins que d'habitude. Ta médiane : ${fr1(lm)}.`, `A quarter fewer than usual. Your median: ${Math.round(lm * 10) / 10}.`) });
  }
  const spent = values((f) => f.extra?.spent);
  const sm = median(spent);
  if (sm !== null && spent.length >= 3) {
    const n = Math.min(97, Math.max(85, Math.round(sm) + 3));
    out.push({ key: "spent", family: "eco", group: "eco", need: PICK_ONLY, measure: (f) => f.extra?.spent ?? null, target: n, better: "higher", unit: "%", title: tl(`Dépenser ${n} % de ce que tu récoltes`, `Spend ${n}% of what you gather`), detail: tl(`Tout ce qui dort en réserve à la fin ne t'a pas servi. Ta médiane : ${Math.round(sm)} %.`, `Whatever sits in your bank at the end did nothing for you. Your median: ${Math.round(sm)}%.`) });
  }
  return out;
}

const meets = (c: { measure: (f: GameFacts) => number | null; target: number; better: "lower" | "higher" }, f: GameFacts) => {
  const v = c.measure(f);
  return v === null ? null : c.better === "lower" ? v <= c.target : v >= c.target;
};

/** Goals a player can pick instead of the automatic ones (Martin, 14/12): the skill goals, the civ challenge, the volume goal. */
export const PICKABLE_GOALS = ["v15", "income10", "bank", "spent", "villagers", "idle", "feudal", "vLost10", "vLost20", "vLostGame", "pressure", "rating", "mvp", "impactShare", "aggressor", "civ", "volume"] as const;
export type PickableGoal = (typeof PICKABLE_GOALS)[number];
export const PICKS_MAX = 3;
export const isPickableGoal = (k: unknown): k is PickableGoal => typeof k === "string" && (PICKABLE_GOALS as readonly string[]).includes(k);

const VOLUME = 10;

function skillGoal(c: Candidate, weekOldest: GameFacts[], recentOldest: GameFacts[]): Goal {
  const results = weekOldest.map((f) => meets(c, f)).filter((r): r is boolean => r !== null);
  const n = results.filter(Boolean).length;
  const hits = c.hits ?? GOAL_HITS;
  return {
    key: c.key,
    title: c.title,
    detail: c.detail,
    target: hits,
    progress: Math.min(n, hits),
    done: n >= hits,
    results,
    curve: { values: recentOldest.map(c.measure).filter((v): v is number => v !== null), limit: c.target, better: c.better, unit: c.unit },
  };
}

function civGoal(challenge: CivChallenge): Goal {
  return {
    key: "civ",
    title: tl(`${challenge.next} parties en ${challenge.civilization}`, `${challenge.next} games in ${challenge.civilization}`),
    detail: tl(`Défi de civilisation, palier suivant après ${challenge.previous || tl("le début", "the start")}.`, `Civilization challenge, next tier after ${challenge.previous || tl("le début", "the start")}.`),
    target: challenge.next,
    progress: Math.min(challenge.games, challenge.next),
    done: challenge.games >= challenge.next,
  };
}

const volumeGoal = (week: AccountGame[]): Goal => ({
  key: "volume",
  title: tl(`${VOLUME} parties cette semaine`, `${VOLUME} games this week`),
  detail: tl("La régularité fait progresser plus vite que les grosses sessions.", "Consistency makes you improve faster than big sessions."),
  target: VOLUME,
  progress: Math.min(week.length, VOLUME),
  done: week.length >= VOLUME,
});

/** The goals the player can pick this week, with their title as they would read (those with no data yet are left out). */
export function goalCatalog(base: Assessment, facts: FactsById, challenge: CivChallenge | null, recent: AccountGame[] = []): { key: PickableGoal; title: string; group: GoalGroup }[] {
  const recentOldest = recent.map((g) => facts.get(g.game.game_id)).filter((f): f is GameFacts => !!f).reverse();
  const all = candidates(base, recentOldest);
  return PICKABLE_GOALS.flatMap((key): { key: PickableGoal; title: string; group: GoalGroup }[] => {
    if (key === "civ") return challenge ? [{ key, title: civGoal(challenge).title, group: "volume" }] : [];
    if (key === "volume") return [{ key, title: volumeGoal([]).title, group: "volume" }];
    const c = all.find((x) => x.key === key);
    return c ? [{ key, title: c.title, group: c.group ?? (c.family === "eco" ? "eco" : "safety") }] : [];
  });
}

/**
 * Three goals for the week (Martin, 14/12): one on the economy, one on the army, both where the player is furthest
 * from the winners of their rank, each met in 3 games of the week; then the civilization challenge (or a volume
 * goal). Each skill goal is followed game by game, with its curve over the recent games.
 * `picked`: the goals the player chose (at most 3, in their order); a pick with no data this week is replaced by an
 * automatic goal, so the week always shows 3.
 */
export function weeklyGoals(base: Assessment, week: AccountGame[], facts: FactsById, challenge: CivChallenge | null, recent: AccountGame[] = [], picked: string[] = []): Goal[] {
  const weekOldest = week.map((g) => facts.get(g.game.game_id)).filter((f): f is GameFacts => !!f).reverse();
  const recentOldest = recent.map((g) => facts.get(g.game.game_id)).filter((f): f is GameFacts => !!f).reverse();
  const all = candidates(base, recentOldest);
  const goals: Goal[] = [];
  const add = (g: Goal | null) => {
    if (g && goals.length < 3 && !goals.some((x) => x.key === g.key)) goals.push(g);
  };
  for (const key of picked.filter(isPickableGoal).slice(0, PICKS_MAX)) {
    if (key === "civ") add(challenge ? civGoal(challenge) : null);
    else if (key === "volume") add(volumeGoal(week));
    else {
      const c = all.find((x) => x.key === key);
      add(c ? skillGoal(c, weekOldest, recentOldest) : null);
    }
  }
  for (const family of ["eco", "army"] as const) {
    if (goals.length >= 3) break;
    // With picks, an automatic goal fills a gap only in a family the player has not picked from.
    if (goals.some((g) => all.find((c) => c.key === g.key)?.family === family)) continue;
    const c = all.filter((x) => x.family === family).sort((a, b) => b.need - a.need)[0];
    if (c) add(skillGoal(c, weekOldest, recentOldest));
  }
  if (challenge) add(civGoal(challenge));
  if (goals.length < 3) add(volumeGoal(week));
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
