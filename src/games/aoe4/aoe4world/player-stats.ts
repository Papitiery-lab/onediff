// Player statistics tab: everything here is computed from the games list (cheap),
// except the age times, which need the game summaries (see the page).

import type { AccountGame } from "./accounts";
import type { Game } from "./types";

/** Filters of the statistics tab, in Martin's order: solo, team, then 1v1 → 4v4 ranked, then quick match. */
export const STATS_FILTERS = [
  { key: "rm_solo", filter: "rm_solo", label: "Classé solo" },
  { key: "rm_team", filter: "rm_team", label: "Classé équipe" },
  { key: "rm_2v2", filter: "rm_2v2", label: "Classé 2v2" },
  { key: "rm_3v3", filter: "rm_3v3", label: "Classé 3v3" },
  { key: "rm_4v4", filter: "rm_4v4", label: "Classé 4v4" },
  { key: "qm_1v1", filter: "qm_1v1", label: "Rapide 1v1" },
  { key: "qm_2v2", filter: "qm_2v2", label: "Rapide 2v2" },
  { key: "qm_3v3", filter: "qm_3v3", label: "Rapide 3v3" },
  { key: "qm_4v4", filter: "qm_4v4", label: "Rapide 4v4" },
] as const;

export type Tally = { key: string; games: number; wins: number; winRate: number };

const rate = (wins: number, games: number) => (games ? Math.round((100 * wins) / games) : 0);

function tally(games: AccountGame[], keyOf: (g: AccountGame) => string | null): Tally[] {
  const by = new Map<string, { games: number; wins: number }>();
  for (const g of games) {
    const k = keyOf(g);
    if (!k || !g.me) continue;
    const t = by.get(k) ?? { games: 0, wins: 0 };
    t.games += 1;
    if (g.me.result === "win") t.wins += 1;
    by.set(k, t);
  }
  return [...by.entries()]
    .map(([key, t]) => ({ key, ...t, winRate: rate(t.wins, t.games) }))
    .sort((a, b) => b.games - a.games || b.winRate - a.winRate);
}

export const civTally = (games: AccountGame[]) => tally(games, (g) => g.me?.civilization ?? null);
/** My result against each civilization met on the other side (one count per enemy civ per game). */
export function enemyCivTally(games: AccountGame[]): Tally[] {
  const by = new Map<string, { games: number; wins: number }>();
  for (const g of games) {
    if (!g.me) continue;
    const mine = g.game.teams.find((team) => team.some((x) => x.player.profile_id === g.me!.profile_id));
    const civs = new Set(g.game.teams.filter((team) => team !== mine).flat().map((x) => x.player.civilization));
    for (const c of civs) {
      const t = by.get(c) ?? { games: 0, wins: 0 };
      t.games += 1;
      if (g.me.result === "win") t.wins += 1;
      by.set(c, t);
    }
  }
  return [...by.entries()].map(([key, t]) => ({ key, ...t, winRate: rate(t.wins, t.games) }));
}

/** Highest win rate first, ties by games (Martin, 06/12: my civs from best to worst). */
export const byWinRate = (xs: Tally[], min = 1) => xs.filter((x) => x.games >= min).sort((a, b) => b.winRate - a.winRate || b.games - a.games);

export const mapTally = (games: AccountGame[]) => tally(games, (g) => g.game.map || null);

export const DURATION_BUCKETS = [
  { key: "lt10", label: "Moins de 10 min", max: 10 * 60 },
  { key: "m10_20", label: "10 à 20 min", max: 20 * 60 },
  { key: "m20_30", label: "20 à 30 min", max: 30 * 60 },
  { key: "gt30", label: "Plus de 30 min", max: Infinity },
];

/** Games and win rate by game length, in the order of DURATION_BUCKETS (empty buckets kept). */
export function durationTally(games: AccountGame[]): (Tally & { label: string })[] {
  const t = tally(games, (g) => DURATION_BUCKETS.find((b) => g.game.duration < b.max)!.key);
  return DURATION_BUCKETS.map((b) => ({
    label: b.label,
    ...(t.find((x) => x.key === b.key) ?? { key: b.key, games: 0, wins: 0, winRate: 0 }),
  }));
}

export type FormEntry = { gameId: number; account: number; result: "win" | "loss" | null; diff: number | null; map: string };

/** The latest games, newest first, with the rating change of each. */
export function recentForm(games: AccountGame[], n = 10): FormEntry[] {
  return games.slice(0, n).map((g) => ({
    gameId: g.game.game_id,
    account: g.account,
    result: g.me?.result ?? null,
    diff: g.me?.rating_diff ?? g.me?.mmr_diff ?? null,
    map: g.game.map,
  }));
}

export type Teammate = { profileId: number; name: string; games: number; wins: number; winRate: number };

/** Players met most often on the same team. The player's own accounts are left out. */
export function frequentTeammates(games: AccountGame[], ownIds: number[], min = 2, max = 6): Teammate[] {
  const own = new Set(ownIds);
  const by = new Map<number, Teammate>();
  for (const { game, me } of games) {
    if (!me) continue;
    const team = game.teams.find((t) => t.some((x) => x.player.profile_id === me.profile_id));
    for (const { player } of team ?? []) {
      if (own.has(player.profile_id)) continue;
      const t = by.get(player.profile_id) ?? { profileId: player.profile_id, name: player.name, games: 0, wins: 0, winRate: 0 };
      t.games += 1;
      if (me.result === "win") t.wins += 1;
      by.set(player.profile_id, t);
    }
  }
  return [...by.values()]
    .filter((t) => t.games >= min)
    .map((t) => ({ ...t, winRate: rate(t.wins, t.games) }))
    .sort((a, b) => b.games - a.games)
    .slice(0, max);
}

export type Rival = { profileId: number; name: string; games: number; wins: number; losses: number; winRate: number; civs: string[] };

/** Opponents faced more than once, most often first, with the player's record against them and the civs they play. */
export function frequentRivals(games: AccountGame[], ownIds: number[], min = 2, max = 6): Rival[] {
  const own = new Set(ownIds);
  const by = new Map<number, Rival & { civCount: Map<string, number> }>();
  for (const { game, me } of games) {
    if (!me || me.result === null) continue;
    for (const team of game.teams) {
      if (team.some((x) => x.player.profile_id === me.profile_id)) continue;
      for (const { player } of team) {
        if (own.has(player.profile_id)) continue;
        const r = by.get(player.profile_id) ?? { profileId: player.profile_id, name: player.name, games: 0, wins: 0, losses: 0, winRate: 0, civs: [], civCount: new Map() };
        r.games += 1;
        if (me.result === "win") r.wins += 1;
        else r.losses += 1;
        if (player.civilization) r.civCount.set(player.civilization, (r.civCount.get(player.civilization) ?? 0) + 1);
        by.set(player.profile_id, r);
      }
    }
  }
  return [...by.values()]
    .filter((r) => r.games >= min)
    .map(({ civCount, ...r }) => ({ ...r, winRate: rate(r.wins, r.games), civs: [...civCount].sort((a, b) => b[1] - a[1]).slice(0, 2).map(([c]) => c) }))
    .sort((a, b) => b.games - a.games || b.wins - a.wins)
    .slice(0, max);
}

/** Seasons present in the games, newest first. */
export const seasonsOf = (games: Game[]) =>
  [...new Set(games.map((g) => g.season).filter((s): s is number => typeof s === "number"))].sort((a, b) => b - a);

export function median(values: number[]): number | null {
  if (values.length === 0) return null;
  const s = [...values].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : Math.round((s[m - 1] + s[m]) / 2);
}

export type AgeKey = "feudalAt" | "castleAt" | "imperialAt";
export const AGE_ROWS: { key: AgeKey; label: string }[] = [
  { key: "feudalAt", label: "Féodal" },
  { key: "castleAt", label: "Château" },
  { key: "imperialAt", label: "Impérial" },
];

export type AgeRow = { key: AgeKey; label: string; games: number; win: number | null; loss: number | null };
type AgeSample = { result: "win" | "loss" | null } & Record<AgeKey, number | null>;

/** Median time of each age-up, in wins and in losses. */
export function ageTimes(samples: AgeSample[]): AgeRow[] {
  return AGE_ROWS.map(({ key, label }) => {
    const reached = samples.filter((s) => s[key] !== null);
    const times = (r: "win" | "loss") => reached.filter((s) => s.result === r).map((s) => s[key] as number);
    return { key, label, games: reached.length, win: median(times("win")), loss: median(times("loss")) };
  });
}

const minutes = (s: number) => {
  const m = Math.round(s / 60);
  return `${m} minute${m > 1 ? "s" : ""}`;
};
const AGE_EN: Record<AgeKey, string> = { feudalAt: "Feudal Age", castleAt: "Castle Age", imperialAt: "Imperial Age" };

/**
 * One sentence on the biggest gap between wins and losses, or null when nothing stands out
 * (gaps under 30 s in Feudal or 90 s later are noise on a handful of games).
 */
export function ageAdvice(rows: AgeRow[], lang: "fr" | "en" = "fr"): string | null {
  const gaps = rows
    .filter((r) => r.win !== null && r.loss !== null)
    .map((r) => ({ r, gap: (r.loss as number) - (r.win as number), min: r.key === "feudalAt" ? 30 : 90 }))
    .filter((x) => Math.abs(x.gap) >= x.min)
    .sort((a, b) => Math.abs(b.gap) / b.min - Math.abs(a.gap) / a.min);
  const top = gaps[0];
  if (!top) return null;
  if (lang === "en") {
    const age = AGE_EN[top.r.key];
    if (top.gap > 0)
      return top.r.key === "feudalAt"
        ? `You reach the ${age} ${top.gap} s later when you lose. A clean, steady opening wins games.`
        : `You reach the ${age} ${minutes(top.gap)} later when you lose. Aging up on time matters: aim for your winning time.`;
    return top.r.key === "feudalAt"
      ? `You reach the ${age} ${-top.gap} s earlier when you lose. A fast age-up with no army behind it gets punished.`
      : `You reach the ${age} ${minutes(-top.gap)} earlier when you lose. A fast age-up with no army behind it costs games: check what your opponent does before aging up.`;
  }
  const age = top.r.label;
  if (top.gap > 0)
    return top.r.key === "feudalAt"
      ? `Tu passes en ${age} ${top.gap} s plus tard quand tu perds. Une ouverture propre et régulière vaut des parties.`
      : `Tu passes en ${age} ${minutes(top.gap)} plus tard quand tu perds. Monter à l'heure compte : vise ton temps de victoire.`;
  return top.r.key === "feudalAt"
    ? `Tu passes en ${age} ${-top.gap} s plus tôt quand tu perds. Une montée rapide sans armée derrière se fait punir.`
    : `Tu passes en ${age} ${minutes(-top.gap)} plus tôt quand tu perds. Une montée rapide sans armée derrière te coûte des parties : regarde ce que fait l'adversaire avant de monter.`;
}

/** Per-season stats of the filtered games. */
export function summary(games: AccountGame[]) {
  const withMe = games.filter((g) => g.me);
  const wins = withMe.filter((g) => g.me!.result === "win").length;
  return { games: withMe.length, wins, losses: withMe.length - wins, winRate: rate(wins, withMe.length) };
}

export type HeadToHead = {
  together: { games: number; wins: number; winRate: number };
  against: { games: number; wins: number; winRate: number };
  /** Latest shared games, newest first, from A's side. */
  latest: { game: Game; together: boolean; result: "win" | "loss" | null }[];
};

/** Games A and B played together or against each other, counted from A's side. */
export function headToHead(games: Game[], a: number, b: number): HeadToHead {
  const together = { games: 0, wins: 0, winRate: 0 };
  const against = { games: 0, wins: 0, winRate: 0 };
  const latest: HeadToHead["latest"] = [];
  for (const game of games) {
    const teamOf = (id: number) => game.teams.findIndex((t) => t.some((x) => x.player.profile_id === id));
    const ta = teamOf(a);
    const tb = teamOf(b);
    if (ta < 0 || tb < 0) continue;
    const result = game.teams[ta].find((x) => x.player.profile_id === a)!.player.result;
    const bucket = ta === tb ? together : against;
    bucket.games += 1;
    if (result === "win") bucket.wins += 1;
    latest.push({ game, together: ta === tb, result });
  }
  for (const x of [together, against]) x.winRate = rate(x.wins, x.games);
  latest.sort((x, y) => y.game.started_at.localeCompare(x.game.started_at));
  return { together, against, latest: latest.slice(0, 10) };
}

type DigestSample = {
  result: "win" | "loss" | null;
  opening: { label: string } | null;
  titles: { id: string; label: string; good: boolean }[];
  teamPlace: { place: number; size: number } | null;
};

/** Detected openings with their win rate, most played first. */
export function openingTally(samples: DigestSample[]): Tally[] {
  const by = new Map<string, { games: number; wins: number }>();
  for (const s of samples) {
    if (!s.opening) continue;
    const t = by.get(s.opening.label) ?? { games: 0, wins: 0 };
    t.games += 1;
    if (s.result === "win") t.wins += 1;
    by.set(s.opening.label, t);
  }
  return [...by.entries()].map(([key, t]) => ({ key, ...t, winRate: rate(t.wins, t.games) })).sort((a, b) => b.games - a.games);
}

/** How often each title was earned, most frequent first. */
export function titleTally(samples: DigestSample[]) {
  const by = new Map<string, { id: string; label: string; good: boolean; games: number }>();
  for (const s of samples)
    for (const t of s.titles) {
      const x = by.get(t.id) ?? { id: t.id, label: t.label, good: t.good, games: 0 };
      x.games += 1;
      by.set(t.id, x);
    }
  return [...by.values()].sort((a, b) => b.games - a.games);
}

/** Average place by score inside the team, and the average team size, over team games. */
export function averagePlace(samples: DigestSample[]): { place: number; size: number } | null {
  const team = samples.map((s) => s.teamPlace).filter((p): p is { place: number; size: number } => !!p);
  if (team.length === 0) return null;
  const avg = (xs: number[]) => Math.round((10 * xs.reduce((a, b) => a + b, 0)) / xs.length) / 10;
  return { place: avg(team.map((p) => p.place)), size: avg(team.map((p) => p.size)) };
}

/**
 * Win rate by matchup. In 1v1, "my civ > their civ"; in team games, each civilization
 * met on the opposing team (counted once per game, even when two enemies play it).
 */
export function matchupTally(games: AccountGame[], team: boolean): Tally[] {
  const by = new Map<string, { games: number; wins: number }>();
  for (const { game, me } of games) {
    if (!me || !me.result) continue;
    const mine = game.teams.findIndex((t) => t.some((x) => x.player.profile_id === me.profile_id));
    const foes = game.teams.filter((_, i) => i !== mine).flat().map((x) => x.player.civilization);
    const keys = team ? [...new Set(foes)] : foes.slice(0, 1).map((c) => `${me.civilization}>${c}`);
    for (const k of keys) {
      const t = by.get(k) ?? { games: 0, wins: 0 };
      t.games += 1;
      if (me.result === "win") t.wins += 1;
      by.set(k, t);
    }
  }
  return [...by.entries()].map(([key, t]) => ({ key, ...t, winRate: rate(t.wins, t.games) }));
}

/** Win rate against each opening detected on the other side, most met first. */
export function enemyOpeningTally(samples: { result: "win" | "loss" | null; enemyOpenings: { label: string }[] }[]): Tally[] {
  const by = new Map<string, { games: number; wins: number }>();
  for (const s of samples) {
    if (!s.result) continue;
    for (const o of s.enemyOpenings) {
      const t = by.get(o.label) ?? { games: 0, wins: 0 };
      t.games += 1;
      if (s.result === "win") t.wins += 1;
      by.set(o.label, t);
    }
  }
  return [...by.entries()].map(([key, t]) => ({ key, ...t, winRate: rate(t.wins, t.games) })).sort((a, b) => b.games - a.games);
}

/**
 * The best and the worst lines of a tally, with at least `min` games each: favourable ones
 * win half the time or more (best first), unfavourable ones less (worst first).
 */
export function bestAndWorst(tallies: Tally[], min = 2, n = 5) {
  const enough = tallies.filter((t) => t.games >= min);
  return {
    good: enough.filter((t) => t.winRate >= 50).sort((a, b) => b.winRate - a.winRate || b.games - a.games).slice(0, n),
    bad: enough.filter((t) => t.winRate < 50).sort((a, b) => a.winRate - b.winRate || b.games - a.games).slice(0, n),
  };
}

/**
 * Two tops by win rate over the lines with at least `min` games (Martin, 23/12, maps): the best ones, and the worst ones
 * among the rest, so that no line sits in both. A 100 % over a handful of games stays out.
 */
export function topAndBottom<T extends { games: number; winRate: number }>(tallies: T[], min: number, n = 5): { best: T[]; worst: T[] } {
  const ranked = tallies.filter((t) => t.games >= min).sort((a, b) => b.winRate - a.winRate || b.games - a.games);
  const best = ranked.slice(0, n);
  return { best, worst: ranked.slice(n).sort((a, b) => a.winRate - b.winRate || b.games - a.games).slice(0, n) };
}

export type TeamTally = { key: string; games: number; wins: number; winRate: number };
export type TeamStack = {
  /** The usual teammates of this stack (one in 2v2, two in 3v3…), most frequent first. */
  mates: { profileId: number; name: string }[];
  games: number;
  wins: number;
  winRate: number;
  /** Civilization line-ups of the whole team (the player first), most played first: "jin_dynasty+scottish+chinese". */
  comps: TeamTally[];
  /** Maps played with this stack, most played first. */
  maps: TeamTally[];
};

/**
 * Pages d'équipe (Martin, 17/12): the games played with the same usual teammates (Algea and Drumz
 * together, or one of them), their record, most played civilization line-ups and maps. A teammate counts
 * from `min` games together; line-ups and maps need two games to be listed.
 */
export function teamStacks(games: AccountGame[], ownIds: number[], min = 3, max = 3): TeamStack[] {
  const usual = new Map(frequentTeammates(games, ownIds, min, 12).map((m) => [m.profileId, m]));
  if (!usual.size) return [];
  type Acc = { mates: { profileId: number; name: string }[]; games: number; wins: number; comps: Map<string, [number, number]>; maps: Map<string, [number, number]> };
  const by = new Map<string, Acc>();
  const add = (m: Map<string, [number, number]>, k: string, win: boolean) => {
    const v = m.get(k) ?? [0, 0];
    m.set(k, [v[0] + 1, v[1] + (win ? 1 : 0)]);
  };
  for (const { game, me } of games) {
    if (!me || me.result === null) continue;
    const team = game.teams.find((t) => t.some((x) => x.player.profile_id === me.profile_id)) ?? [];
    const mates = team.map((x) => x.player).filter((p) => usual.has(p.profile_id)).sort((a, b) => usual.get(b.profile_id)!.games - usual.get(a.profile_id)!.games);
    if (!mates.length) continue;
    const key = mates.map((p) => p.profile_id).join("+");
    const acc = by.get(key) ?? { mates: mates.map((p) => ({ profileId: p.profile_id, name: p.name })), games: 0, wins: 0, comps: new Map(), maps: new Map() };
    const win = me.result === "win";
    acc.games += 1;
    if (win) acc.wins += 1;
    add(acc.comps, [me.civilization, ...mates.map((p) => p.civilization)].join("+"), win);
    add(acc.maps, game.map, win);
    by.set(key, acc);
  }
  const most = (m: Map<string, [number, number]>) =>
    [...m]
      .filter(([, [g]]) => g >= 2)
      .map(([key, [g, w]]) => ({ key, games: g, wins: w, winRate: rate(w, g) }))
      // Most played first (Martin, 23/12): sorted by win rate, a 100 % over two or three games hid the line-ups really played.
      .sort((a, b) => b.games - a.games || b.winRate - a.winRate)
      .slice(0, 5);
  return [...by.values()]
    .filter((a) => a.games >= min)
    .sort((a, b) => b.mates.length - a.mates.length || b.games - a.games)
    .slice(0, max)
    .map((a) => ({ mates: a.mates, games: a.games, wins: a.wins, winRate: rate(a.wins, a.games), comps: most(a.comps), maps: most(a.maps) }));
}
