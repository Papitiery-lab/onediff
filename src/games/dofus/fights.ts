/**
 * Dofus Kolizéum log kept by the player (nothing is read from the game: Ankama exposes no fight history, so every
 * fight is entered by hand, or from a capture of the end screen the player chooses). Pure statistics, no React.
 */
export const MODES = ["1v1", "2v2", "3v3"] as const;
export type Mode = (typeof MODES)[number];
/** Number of opponents a mode has. */
export const OPPONENTS: Record<Mode, number> = { "1v1": 1, "2v2": 2, "3v3": 3 };

/** Numbers of the end screen, read from a capture of the player. Each line: the player, the teammates, then the opponents; null = not read. */
export const LINE_KEYS = ["dealt", "taken", "healed", "cured", "shield", "shielded"] as const;
export type LineKey = (typeof LINE_KEYS)[number];
/** Where the damage of the player comes from, as the game sorts it under « Total damage dealt » once that line is open: hits, poisons, pushes, glyphs and traps, summons. */
export const SOURCES = ["direct", "poison", "push", "ground", "summon"] as const;
export type Source = (typeof SOURCES)[number];
export type Split = Record<Source, number>;
export type FightFacts = { /** Length in seconds. */ secs?: number; turns?: number; /** The player's own, when the line was open on the capture. */ split?: Split } & Partial<Record<LineKey, (number | null)[]>>;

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
  /** When the player last corrected it: the account keeps the latest copy. */
  edited?: string;
  /** Only when the fight was added from a capture. */
  facts?: FightFacts;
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

export type Day = { /** Midnight of the day, where the player lives. */ at: number; n: number; w: number };
const midnight = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
/** Monday of the week of a day. */
const monday = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7));
/** One column per week, the current one last, Monday first. Days still to come are left out. */
export function calendarOf(fights: Fight[], now: number, weeks: number): Day[][] {
  const count = new Map<number, Tally>();
  for (const f of fights) {
    const k = midnight(new Date(f.at)).getTime(), d = count.get(k) ?? { n: 0, w: 0 };
    d.n++; if (f.win) d.w++;
    count.set(k, d);
  }
  const first = monday(new Date(now));
  return Array.from({ length: weeks }, (_, w) => Array.from({ length: 7 }, (_, i) => {
    // By the calendar and not by 24 hours: two days a year are longer or shorter.
    const at = new Date(first.getFullYear(), first.getMonth(), first.getDate() - (weeks - 1 - w) * 7 + i).getTime();
    return { at, ...(count.get(at) ?? { n: 0, w: 0 }) };
  }).filter((d) => d.at <= now));
}
/** Fights of the current week, from Monday. */
export function weekOf(fights: Fight[], now: number): Tally {
  const from = monday(new Date(now)).getTime();
  const l = fights.filter((f) => Date.parse(f.at) >= from);
  return { n: l.length, w: l.filter((f) => f.win).length };
}
export const MOMENTS = ["morning", "afternoon", "evening", "night"] as const;
export type Moment = (typeof MOMENTS)[number];
/** Results by moment of the day: from 6, from 12, from 18, from midnight. */
export function momentsOf(fights: Fight[]): Record<Moment, Tally> {
  const out = Object.fromEntries(MOMENTS.map((m) => [m, { n: 0, w: 0 }])) as Record<Moment, Tally>;
  for (const f of fights) {
    const h = new Date(f.at).getHours();
    const t = out[h < 6 ? "night" : h < 12 ? "morning" : h < 18 ? "afternoon" : "evening"];
    t.n++; if (f.win) t.w++;
  }
  return out;
}

export type Pace = { n: number; /** Mean length in seconds. */ secs: number; turns: number; /** Damage the player deals in a turn of the fight. */ perTurn: number; /** Share of the damage of their team, in %; null in 1v1. */ share: number | null; taken: number };
/** What the captures say about a set of fights, or null without any. */
export function paceOf(fights: Fight[]): Pace | null {
  const mean = (l: number[]) => (l.length ? l.reduce((a, b) => a + b, 0) / l.length : 0);
  const l = fights.filter((f) => f.facts?.turns && f.facts.secs);
  if (!l.length) return null;
  const hits = l.filter((f) => f.facts!.dealt?.[0] != null);
  const shares = hits.flatMap((f) => {
    const team = f.facts!.dealt!.slice(0, OPPONENTS[f.mode]);
    const all = team.reduce<number>((a, b) => a + (b ?? 0), 0);
    return team.length > 1 && team.every((n) => n !== null) && all ? [(team[0]! / all) * 100] : [];
  });
  return {
    n: l.length,
    secs: Math.round(mean(l.map((f) => f.facts!.secs!))),
    turns: Math.round(mean(l.map((f) => f.facts!.turns!)) * 10) / 10,
    perTurn: Math.round(hits.reduce((a, f) => a + f.facts!.dealt![0]!, 0) / Math.max(1, hits.reduce((a, f) => a + f.facts!.turns!, 0))),
    share: shares.length ? Math.round(mean(shares)) : null,
    taken: Math.round(mean(l.flatMap((f) => f.facts!.taken?.[0] ?? []))),
  };
}

/** Share of each source in the damage of the player over these fights, in %, and how many of them tell it; null without any. */
export function sourcesOf(fights: Fight[]): { n: number; share: Split } | null {
  const l = fights.flatMap((f) => (f.facts?.split ? [f.facts.split] : []));
  const sum = (k: Source) => l.reduce((a, x) => a + x[k], 0);
  const all = SOURCES.reduce((a, k) => a + sum(k), 0);
  return all ? { n: l.length, share: Object.fromEntries(SOURCES.map((k) => [k, Math.round((sum(k) / all) * 100)])) as Split } : null;
}

function cleanFacts(x: unknown, size: number): FightFacts | null {
  if (!x || typeof x !== "object") return null;
  const f = x as Record<string, unknown>;
  const whole = (v: unknown, max: number) => (typeof v === "number" && Number.isFinite(v) && v >= 0 && v <= max ? Math.round(v) : null);
  const out: FightFacts = {};
  const secs = whole(f.secs, 86_400), turns = whole(f.turns, 200);
  if (secs) out.secs = secs;
  if (turns) out.turns = turns;
  for (const k of LINE_KEYS) if (Array.isArray(f[k])) out[k] = Array.from({ length: size * 2 }, (_, i) => whole((f[k] as unknown[])[i], 9_999_999));
  if (f.split && typeof f.split === "object") {
    const split = SOURCES.map((k) => [k, whole((f.split as Record<string, unknown>)[k], 9_999_999)] as const);
    if (split.every(([, n]) => n !== null)) out.split = Object.fromEntries(split) as Split;
  }
  return Object.keys(out).length ? out : null;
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
  const facts = cleanFacts(f.facts, OPPONENTS[f.mode as Mode]);
  const rating = typeof f.rating === "number" && Number.isFinite(f.rating) ? Math.max(0, Math.min(99_999, Math.round(f.rating))) : undefined;
  return {
    id: f.id, at: f.at, mode: f.mode as Mode, win: f.win, mine: slug(f.mine), opp,
    ...(ally.some(Boolean) ? { ally } : {}),
    oppName: typeof f.oppName === "string" ? f.oppName.slice(0, 40) : "",
    ...(rating != null ? { rating } : {}),
    ...(typeof f.buildId === "string" && f.buildId.length <= 64 ? { buildId: f.buildId } : {}),
    note: typeof f.note === "string" ? f.note.slice(0, 300) : "",
    ...(typeof f.edited === "string" && !Number.isNaN(Date.parse(f.edited)) ? { edited: f.edited } : {}),
    ...(facts ? { facts } : {}),
  };
}

/** A fight with corrections. The numbers of a capture stay when the places of the players do. */
export function corrected(f: Fight, next: Partial<Omit<Fight, "id" | "edited">>, now: number): Fight {
  const out: Fight = { ...f, ...next, edited: new Date(now).toISOString() };
  if (!next.facts && out.facts && out.mode !== f.mode) out.facts = Object.fromEntries(Object.entries(out.facts).filter(([k]) => !(LINE_KEYS as readonly string[]).includes(k)));
  return Object.fromEntries(Object.entries(out).filter(([, v]) => v !== undefined)) as Fight;
}
