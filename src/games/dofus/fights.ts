/**
 * Dofus Kolizéum log kept by the player (nothing is read from the game: Ankama exposes no fight history, so every
 * fight is entered by hand, like KoliTracker and Dofzel do). Pure statistics, no React.
 */
export const MODES = ["1v1", "2v2", "3v3"] as const;
export type Mode = (typeof MODES)[number];
/** Number of opponents a mode has. */
export const OPPONENTS: Record<Mode, number> = { "1v1": 1, "2v2": 2, "3v3": 3 };

export type Fight = {
  id: string;
  /** ISO date and time of the fight. */
  at: string;
  mode: Mode;
  win: boolean;
  /** The player's class (slug) and the opponents' classes (slugs; empty = not noted). */
  mine: string;
  /** The teammates' classes (slugs; empty = not noted), in 2v2 and 3v3. */
  ally?: string[];
  opp: string[];
  oppName: string;
  /** Kolizéum rating after the fight, when the player notes it. */
  rating?: number;
  /** Id of the saved build used, when the player links one. */
  buildId?: string;
  note: string;
};

export type Tally = { n: number; w: number };
export const rate = (t: Tally) => (t.n ? Math.round((t.w / t.n) * 100) : 0);
const add = (m: Map<string, Tally>, key: string, win: boolean) => {
  const t = m.get(key) ?? { n: 0, w: 0 };
  t.n++;
  if (win) t.w++;
  m.set(key, t);
};

export type FightStats = {
  total: Tally;
  byMode: Record<Mode, Tally>;
  byOpp: [string, Tally][];
  byMine: [string, Tally][];
  /** The player's teams, their class first, once every teammate is noted: most played first. */
  byTeam: { team: string[]; tally: Tally }[];
  /** Newest first, at most 10: true = win. */
  form: boolean[];
  streak: { win: boolean; n: number };
  bestWinStreak: number;
  /** Rating notes, oldest first. */
  ratings: { at: string; rating: number }[];
  /** Opponent classes met at least 3 times, hardest first: where to work next. */
  toWorkOn: [string, Tally][];
  /** Opponent classes beaten most often (at least 3 fights). */
  strengths: [string, Tally][];
};

export function fightStats(fights: Fight[]): FightStats {
  const sorted = [...fights].sort((a, b) => (a.at < b.at ? 1 : -1));
  const total: Tally = { n: 0, w: 0 };
  const byMode = Object.fromEntries(MODES.map((m) => [m, { n: 0, w: 0 }])) as Record<Mode, Tally>;
  const opp = new Map<string, Tally>();
  const mine = new Map<string, Tally>();
  const teams = new Map<string, Tally>();
  for (const f of sorted) {
    total.n++;
    if (f.win) total.w++;
    const mt = byMode[f.mode];
    if (mt) {
      mt.n++;
      if (f.win) mt.w++;
    }
    for (const c of new Set(f.opp.filter(Boolean))) add(opp, c, f.win);
    if (f.mine) add(mine, f.mine, f.win);
    const mates = (f.ally ?? []).filter(Boolean);
    if (f.mine && mates.length > 0 && mates.length === OPPONENTS[f.mode] - 1) add(teams, [f.mine, ...mates.sort()].join("+"), f.win);
  }
  let streakN = 0;
  const streakWin = sorted[0]?.win ?? true;
  for (const f of sorted) {
    if (f.win !== streakWin) break;
    streakN++;
  }
  let best = 0;
  let run = 0;
  for (const f of [...sorted].reverse()) {
    run = f.win ? run + 1 : 0;
    best = Math.max(best, run);
  }
  const byRate = (a: [string, Tally], b: [string, Tally]) => rate(a[1]) - rate(b[1]) || b[1].n - a[1].n;
  const enough = [...opp].filter(([, t]) => t.n >= 3);
  return {
    total,
    byMode,
    byOpp: [...opp].sort((a, b) => b[1].n - a[1].n),
    byMine: [...mine].sort((a, b) => b[1].n - a[1].n),
    byTeam: [...teams].sort((a, b) => b[1].n - a[1].n).map(([k, tally]) => ({ team: k.split("+"), tally })),
    form: sorted.slice(0, 10).map((f) => f.win),
    streak: { win: streakWin, n: streakN },
    bestWinStreak: best,
    ratings: sorted.filter((f) => typeof f.rating === "number").map((f) => ({ at: f.at, rating: f.rating as number })).reverse(),
    toWorkOn: enough.filter(([, t]) => rate(t) < 50).sort(byRate).slice(0, 3),
    strengths: enough.filter(([, t]) => rate(t) >= 50).sort((a, b) => byRate(b, a)).slice(0, 3),
  };
}

/** A fight read from the API or the browser, or null when it is not one. */
export function cleanFight(x: unknown): Fight | null {
  if (!x || typeof x !== "object") return null;
  const f = x as Record<string, unknown>;
  if (typeof f.id !== "string" || typeof f.at !== "string" || Number.isNaN(Date.parse(f.at))) return null;
  if (!MODES.includes(f.mode as Mode) || typeof f.win !== "boolean") return null;
  const slug = (s: unknown) => (typeof s === "string" && /^[a-z0-9-]{1,24}$/.test(s) ? s : "");
  const opp = Array.isArray(f.opp) ? f.opp.map(slug).slice(0, 3) : [];
  const ally = Array.isArray(f.ally) ? f.ally.map(slug).slice(0, OPPONENTS[f.mode as Mode] - 1) : [];
  const rating = typeof f.rating === "number" && Number.isFinite(f.rating) ? Math.max(0, Math.min(99_999, Math.round(f.rating))) : undefined;
  return {
    id: f.id, at: f.at, mode: f.mode as Mode, win: f.win, mine: slug(f.mine), opp,
    ...(ally.some(Boolean) ? { ally } : {}),
    oppName: typeof f.oppName === "string" ? f.oppName.slice(0, 40) : "",
    ...(rating != null ? { rating } : {}),
    ...(typeof f.buildId === "string" && f.buildId.length <= 64 ? { buildId: f.buildId } : {}),
    note: typeof f.note === "string" ? f.note.slice(0, 300) : "",
  };
}
