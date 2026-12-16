// Team compositions for ranked 2v2, 3v3 and 4v4: which civilizations go well together, and a
// game plan for a chosen team (roles, positions, timings, units), against a known enemy team or not.
//
// What it rests on:
// - Strength of a civ in a mode: its aoe4world win rate in that mode (all levels, current patch).
// - Synergy of two civs on the same team: a sample of recent ranked team games played by the top
//   of the team ladder (scripts/aoe4-team-sample.mjs → data/team-sample.json). The pair's win rate
//   is compared with what the two civs win apart, then pulled toward zero when there are few games.
// - Game plans: rules written from the knowledge base (build archetypes, civ styles, counters).
// - Armies: armies.ts (top players' real armies, answers to the enemy's, team duties).
// Pure functions; the page passes the data in.

import { teamArmies, type AgeArmy, type ArmyData } from "./armies";

export type TeamMode = "rm_1v1" | "rm_2v2" | "rm_3v3" | "rm_4v4";
export const TEAM_MODES: TeamMode[] = ["rm_1v1", "rm_2v2", "rm_3v3", "rm_4v4"];
export const teamSize = (mode: TeamMode) => Number(mode[3]);
/** aoe4world leaderboard of a mode's civ stats (1v1 stats live under rm_solo). */
export const statsLeaderboard = (mode: TeamMode) => (mode === "rm_1v1" ? "rm_solo" : mode);
export const EMPTY_SAMPLE: SampleMode = { games: 0, rating: 0, civs: {}, pairs: {}, vs: {} };

export type SampleMode = {
  games: number;
  rating: number;
  /** [wins, games] of a civ's team. */
  civs: Record<string, [number, number]>;
  /** Same team, key "a+b" with a ≤ b. */
  pairs: Record<string, [number, number]>;
  /** Opposite teams, key "a>b": result of a's team. */
  vs: Record<string, [number, number]>;
};
export type TeamSample = { generatedAt: string; since: string; players: number; modes: Record<Exclude<TeamMode, "rm_1v1">, SampleMode> };

/** Early plan most played by the civ in team games (aoe4-build-archetypes, civsTypical). */
export type Tempo = "rush" | "pressure" | "fastCastle" | "boom";
export type Army = "cav" | "archer" | "inf" | "gun" | "elephant" | "monk";
type Profile = { tempo: Tempo; spike: 2 | 3 | 4; army: Army[]; trade: boolean };

// Written from the knowledge base (civ styles, archetypes) and the usual team play: an opinion, kept short.
export const CIV_PROFILES: Record<string, Profile> = {
  abbasid_dynasty: { tempo: "boom", spike: 3, army: ["archer", "inf"], trade: true },
  ayyubids: { tempo: "fastCastle", spike: 3, army: ["cav", "archer"], trade: true },
  byzantines: { tempo: "fastCastle", spike: 3, army: ["inf", "cav"], trade: false },
  chinese: { tempo: "boom", spike: 4, army: ["gun", "archer"], trade: false },
  delhi_sultanate: { tempo: "fastCastle", spike: 4, army: ["elephant", "inf"], trade: false },
  order_of_the_dragon: { tempo: "pressure", spike: 3, army: ["inf", "cav"], trade: false },
  english: { tempo: "pressure", spike: 2, army: ["archer", "inf"], trade: false },
  french: { tempo: "pressure", spike: 2, army: ["cav", "archer"], trade: true },
  golden_horde: { tempo: "rush", spike: 2, army: ["cav", "archer"], trade: true },
  house_of_lancaster: { tempo: "boom", spike: 3, army: ["archer", "inf"], trade: false },
  holy_roman_empire: { tempo: "fastCastle", spike: 3, army: ["inf", "monk"], trade: false },
  japanese: { tempo: "fastCastle", spike: 3, army: ["inf", "archer"], trade: false },
  jeanne_darc: { tempo: "pressure", spike: 2, army: ["cav", "archer"], trade: true },
  jin_dynasty: { tempo: "rush", spike: 2, army: ["cav", "gun"], trade: true },
  knights_templar: { tempo: "boom", spike: 3, army: ["cav", "inf"], trade: false },
  macedonian_dynasty: { tempo: "pressure", spike: 3, army: ["inf", "cav"], trade: false },
  malians: { tempo: "boom", spike: 3, army: ["archer", "inf"], trade: true },
  mongols: { tempo: "rush", spike: 2, army: ["cav", "archer"], trade: true },
  ottomans: { tempo: "boom", spike: 3, army: ["gun", "cav"], trade: false },
  rus: { tempo: "boom", spike: 3, army: ["cav", "archer"], trade: false },
  scots: { tempo: "pressure", spike: 3, army: ["inf", "archer"], trade: false },
  sengoku_daimyo: { tempo: "boom", spike: 3, army: ["inf", "archer"], trade: false },
  tughlaq_dynasty: { tempo: "fastCastle", spike: 3, army: ["elephant", "archer"], trade: false },
  vikings: { tempo: "pressure", spike: 2, army: ["inf"], trade: false },
  zhu_xis_legacy: { tempo: "fastCastle", spike: 3, army: ["gun", "inf"], trade: false },
};
export const TEAM_CIVS = Object.keys(CIV_PROFILES);

/**
 * Plans each civ plays well, best first (civsTypical of aoe4-build-archetypes.json: dark age rush,
 * Feudal all-in or pressure, fast Castle, 2 TC boom). The first one is its usual plan.
 */
export const CIV_PLANS: Record<string, Tempo[]> = {
  abbasid_dynasty: ["boom", "fastCastle"],
  ayyubids: ["fastCastle", "pressure"],
  byzantines: ["fastCastle", "rush"],
  chinese: ["pressure", "boom"],
  delhi_sultanate: ["fastCastle", "pressure"],
  order_of_the_dragon: ["pressure", "fastCastle"],
  english: ["pressure", "boom"],
  french: ["pressure", "boom"],
  golden_horde: ["rush", "pressure"],
  house_of_lancaster: ["boom", "pressure"],
  holy_roman_empire: ["fastCastle", "pressure"],
  japanese: ["fastCastle", "rush"],
  jeanne_darc: ["pressure", "boom"],
  jin_dynasty: ["rush", "pressure"],
  knights_templar: ["boom", "pressure"],
  macedonian_dynasty: ["pressure", "fastCastle"],
  malians: ["boom", "pressure"],
  mongols: ["rush", "pressure"],
  ottomans: ["boom", "pressure"],
  rus: ["boom", "fastCastle"],
  scots: ["pressure", "boom"],
  sengoku_daimyo: ["boom", "rush"],
  tughlaq_dynasty: ["fastCastle", "pressure"],
  vikings: ["pressure", "boom"],
  zhu_xis_legacy: ["fastCastle", "pressure"],
};

/** Usual army of each civ in Feudal (2) and Castle (3): data.aoe4world unit ids, main unit first. */
export const CIV_ARMY: Record<string, Record<2 | 3, string[]>> = {
  abbasid_dynasty: { 2: ["spearman", "archer", "horseman"], 3: ["camel_archer", "crossbowman", "ghulam"] },
  ayyubids: { 2: ["desert_raider", "archer", "spearman"], 3: ["desert_raider", "camel_lancer", "crossbowman"] },
  byzantines: { 2: ["limitanei", "archer", "horseman"], 3: ["cataphract", "limitanei", "crossbowman"] },
  chinese: { 2: ["zhuge_nu", "spearman", "horseman"], 3: ["zhuge_nu", "fire_lancer", "crossbowman"] },
  delhi_sultanate: { 2: ["archer", "spearman", "ghazi_raider"], 3: ["war_elephant", "tower_elephant", "man_at_arms"] },
  order_of_the_dragon: { 2: ["gilded_man_at_arms", "gilded_archer", "gilded_spearman"], 3: ["gilded_knight", "gilded_crossbowman", "gilded_landsknecht"] },
  english: { 2: ["longbowman", "man_at_arms", "spearman"], 3: ["longbowman", "man_at_arms", "knight"] },
  french: { 2: ["royal_knight", "archer", "spearman"], 3: ["royal_knight", "arbaletrier", "archer"] },
  golden_horde: { 2: ["keshik", "horseman", "archer"], 3: ["keshik", "kipchak_archer", "torguud"] },
  house_of_lancaster: { 2: ["yeoman", "hobelar", "spearman"], 3: ["yeoman", "demilancer", "earls_guard"] },
  holy_roman_empire: { 2: ["man_at_arms", "spearman", "archer"], 3: ["man_at_arms", "crossbowman", "knight"] },
  japanese: { 2: ["samurai", "yumi_ashigaru", "onna_bugeisha"], 3: ["samurai", "onna_musha", "yumi_ashigaru"] },
  jeanne_darc: { 2: ["royal_knight", "archer", "spearman"], 3: ["royal_knight", "arbaletrier", "man_at_arms"] },
  jin_dynasty: { 2: ["iron_pagoda", "mohe_tribesman", "spearman"], 3: ["iron_pagoda", "mohe_tribesman", "crossbowman"] },
  knights_templar: { 2: ["chevalier_confrere", "serjeant", "archer"], 3: ["hospitaller_knight", "genoese_crossbowman", "serjeant"] },
  macedonian_dynasty: { 2: ["varangian_guard", "horseman", "bogmadr"], 3: ["varangian_guard", "riddari", "crossbowman"] },
  malians: { 2: ["musofadi_warrior", "javelin_thrower", "sofa"], 3: ["sofa", "donso", "javelin_thrower"] },
  mongols: { 2: ["mangudai", "horseman", "keshik"], 3: ["mangudai", "keshik", "khans_hunter"] },
  ottomans: { 2: ["sipahi", "archer", "spearman"], 3: ["janissary", "sipahi", "crossbowman"] },
  rus: { 2: ["knight", "archer", "horseman"], 3: ["horse_archer", "knight", "crossbowman"] },
  scots: { 2: ["highland_archer", "man_at_arms", "pikeman"], 3: ["gallowglass", "highland_archer", "crossbowman"] },
  sengoku_daimyo: { 2: ["yumi_ashigaru", "naginata_samurai", "yari_cavalry"], 3: ["tanegashima_ashigaru", "kanabo_samurai", "mounted_samurai"] },
  tughlaq_dynasty: { 2: ["raider_elephant", "archer", "spearman"], 3: ["war_elephant", "crossbowman", "man_at_arms"] },
  vikings: { 2: ["bondi", "berserker", "archer"], 3: ["bondi", "hirdman", "berserker"] },
  zhu_xis_legacy: { 2: ["palace_guard", "zhuge_nu", "spearman"], 3: ["palace_guard", "zhuge_nu", "crossbowman"] },
};

/** Reference timings in seconds (aoe4-build-archetypes.json). */
export const TIMINGS: Record<Tempo, { key: "army" | "feudal" | "castle" | "secondTc"; from: number; to: number }[]> = {
  rush: [{ key: "army", from: 60, to: 180 }, { key: "feudal", from: 300, to: 420 }],
  pressure: [{ key: "feudal", from: 230, to: 290 }, { key: "castle", from: 630, to: 800 }],
  fastCastle: [{ key: "feudal", from: 210, to: 345 }, { key: "castle", from: 350, to: 510 }],
  boom: [{ key: "secondTc", from: 270, to: 420 }, { key: "castle", from: 510, to: 780 }],
};

const logit = (p: number) => Math.log(p / (1 - p));
const sigmoid = (x: number) => 1 / (1 + Math.exp(-x));
const clampP = (p: number) => Math.min(0.95, Math.max(0.05, p));
/** Pseudo-games that pull a small sample toward "no effect". */
const PRIOR = 40;
/** A pair never moves the team by more than this (log-odds): small samples stay modest. */
const MAX_SYNERGY = 0.35;
const pairKey = (a: string, b: string) => (a <= b ? `${a}+${b}` : `${b}+${a}`);

export type TeamModel = {
  /** Log-odds of the civ's win rate in the mode (0 = 50 %). */
  strength: (civ: string) => number;
  /** Extra log-odds when the two civs play together, with the games behind it. */
  synergy: (a: string, b: string) => { value: number; games: number; winRate: number | null };
  /** Extra log-odds for a's team when b is in front of it. */
  versus: (a: string, b: string) => { value: number; games: number };
  /** 1v1 only: a's win rate (0..1) against b, from aoe4world matchups, pulled toward the civs' strength. */
  matchup: (a: string, b: string) => { chance: number; games: number } | null;
  sample: SampleMode;
};

/** aoe4world 1v1 matchups: "a>b" → [win rate in %, games]. */
export type Matchups = Record<string, [number, number]>;

/** `winRates`: aoe4world win rate in % per civ for the mode; civs missing from it fall back to the sample. */
export function teamModel(sample: SampleMode, winRates: Record<string, number>, matchups: Matchups = {}): TeamModel {
  const sampleLogit = (c: string) => {
    const [w, n] = sample.civs[c] ?? [0, 0];
    return logit((w + PRIOR / 2) / (n + PRIOR));
  };
  const strength = (c: string) => (winRates[c] != null ? logit(clampP(winRates[c] / 100)) : sampleLogit(c));
  const residual = ([w, n]: [number, number], expected: number) => {
    const p = (w + PRIOR * sigmoid(expected)) / (n + PRIOR);
    return Math.max(-MAX_SYNERGY, Math.min(MAX_SYNERGY, logit(clampP(p)) - expected));
  };
  return {
    strength,
    synergy(a, b) {
      const obs = sample.pairs[pairKey(a, b)];
      if (!obs) return { value: 0, games: 0, winRate: null };
      return { value: residual(obs, sampleLogit(a) + sampleLogit(b)), games: obs[1], winRate: (obs[0] / obs[1]) * 100 };
    },
    versus(a, b) {
      const obs = sample.vs[`${a}>${b}`];
      if (!obs) return { value: 0, games: 0 };
      return { value: residual(obs, sampleLogit(a) - sampleLogit(b)), games: obs[1] };
    },
    matchup(a, b) {
      const obs = matchups[`${a}>${b}`];
      if (!obs) return null;
      const [rate, n] = obs;
      const prior = sigmoid(strength(a) - strength(b));
      return { chance: (rate / 100 * n + PRIOR * prior) / (n + PRIOR), games: n };
    },
    sample,
  };
}

const pairsOf = <T>(list: T[]) => list.flatMap((a, i) => list.slice(i + 1).map((b) => [a, b] as [T, T]));

const mean = (xs: number[]) => (xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : 0);

/**
 * Log-odds of the team against an average team: the mean strength of its civs plus the mean
 * synergy of its pairs. Means, not sums, so a 4v4 estimate stays as modest as a 2v2 one.
 */
export function teamScore(model: TeamModel, civs: string[]): number {
  return mean(civs.map((c) => model.strength(c))) + mean(pairsOf(civs).map(([a, b]) => model.synergy(a, b).value));
}

/** Chance that `ours` beats `theirs` (0..1). Without an enemy, against an average team. */
export function winChance(model: TeamModel, ours: string[], theirs: string[] = []): number {
  if (ours.length === 1 && theirs.length === 1) {
    const m = model.matchup(ours[0], theirs[0]);
    if (m) return m.chance;
  }
  let x = teamScore(model, ours) - (theirs.length ? teamScore(model, theirs) : 0);
  if (theirs.length) x += mean(ours.flatMap((a) => theirs.map((b) => model.versus(a, b).value)));
  return sigmoid(x);
}

export type RankedTeam = { civs: string[]; chance: number; games: number };

/** Best teams of `size` civs that contain `fixed`. The civs added are all different (more useful than four of the same). */
export function bestTeams(
  model: TeamModel,
  size: number,
  { fixed = [], theirs = [], limit = 10, civs = TEAM_CIVS }: { fixed?: string[]; theirs?: string[]; limit?: number; civs?: string[] } = {},
): RankedTeam[] {
  const free = size - fixed.length;
  if (free < 0) return [];
  const out: RankedTeam[] = [];
  const walk = (start: number, picked: string[]) => {
    if (picked.length === free) {
      const team = [...fixed, ...picked];
      const games =
        team.length === 1 && theirs.length === 1
          ? (model.matchup(team[0], theirs[0])?.games ?? 0)
          : pairsOf(team).reduce((s, [a, b]) => s + model.synergy(a, b).games, 0);
      out.push({ civs: team, chance: winChance(model, team, theirs), games });
      return;
    }
    for (let i = start; i < civs.length; i++) if (!fixed.includes(civs[i])) walk(i + 1, [...picked, civs[i]]);
  };
  walk(0, []);
  return out.sort((a, b) => b.chance - a.chance).slice(0, limit);
}

export type Role = Tempo;
export type Position = "flank" | "pocket";
/** A line of the plan: a message key and its values (arrays of strings are civ ids, to be listed). */
export type Line = { key: string; values?: Record<string, string | number | string[]> };
export type { AgeArmy };
export type PlayerPlan = {
  civ: string;
  role: Role;
  /** The civ's usual plan, when the plan changed (because of the other team, the map or the team's balance). */
  usual: Role | null;
  /** Why it changed: "team" when another plan was needed in the team (nobody hits early, or everybody does). */
  usualWhy: "team" | "matchup" | null;
  position: Position | null;
  timings: (typeof TIMINGS)[Tempo];
  armies: AgeArmy[];
};
export type TeamPlan = {
  players: PlayerPlan[];
  /** The other team's usual plans and armies, to know what is coming. */
  enemies: PlayerPlan[];
  /** Team notes: tempo, gaps, trade, best pair. */
  team: Line[];
  /** Against the enemy team: their threats, and who answers them. */
  enemy: Line[];
  chance: number;
};


const profile = (c: string): Profile => CIV_PROFILES[c] ?? { tempo: "boom", spike: 3, army: ["inf", "archer"], trade: false };
const plansOf = (c: string): Tempo[] => CIV_PLANS[c] ?? [profile(c).tempo];
/** Civs whose villagers shoot back (English and Lancaster longbow villagers): a Dark Age rush gets nothing against them. */
const ARCHER_VILLAGERS = new Set(["english", "house_of_lancaster"]);
/**
 * A Dark Age rush only pays in 1v1 and 2v2: 3v3 and 4v4 maps are too big to cross in time, and
 * villagers that shoot back stop it.
 */
export const canRush = (teamSize: number, theirs: string[]) => teamSize <= 2 && !theirs.some((c) => ARCHER_VILLAGERS.has(c));
/** The plans a civ can play here, best first: without the Dark Age rush when it cannot work. */
const plansHere = (c: string, teamSize: number, theirs: string[]): Tempo[] => {
  const all = plansOf(c);
  if (canRush(teamSize, theirs)) return all;
  const kept = all.filter((p) => p !== "rush");
  return kept.length ? kept : ["pressure"];
};
const EARLY_ROLES = new Set<Role>(["rush", "pressure"]);
const POCKET_SCORE: Record<Tempo, number> = { boom: 2, fastCastle: 1.5, pressure: 0, rush: -1 };
/** What beats each kind of army, and the army kind of ours that does it best. */
const ANSWER: Record<Army, { counter: string; by: Army[] }> = {
  cav: { counter: "spears", by: ["inf", "elephant"] },
  archer: { counter: "cavAndMaa", by: ["cav", "inf"] },
  inf: { counter: "archersXbows", by: ["archer", "gun"] },
  gun: { counter: "horsemenMangonels", by: ["cav"] },
  elephant: { counter: "spearsXbows", by: ["archer", "inf"] },
  monk: { counter: "lightCav", by: ["cav"] },
};

/** Share of the enemy civs whose usual plan hits early (rush or Feudal pressure). */
const aggression = (theirs: string[]) => (theirs.length ? theirs.filter((c) => EARLY_ROLES.has(plansOf(c)[0])).length / theirs.length : 0.5);

/**
 * Plan of each player: their civ's plans, scored against the enemy (greedy plans suffer against
 * aggressive civs, early plans punish greedy ones), then balanced inside the team (one player
 * protects a team of boomers; a team of 3+ keeps one boomer, in the pocket).
 */
/** What a map rewards and makes harder (maps/maps.ts favours and hinders). */
export type MapPlans = { favours: Tempo[]; hinders: Tempo[] };

function roles(ours: string[], theirs: string[], map?: MapPlans): { roles: Role[]; byTeam: boolean[] } {
  const aggr = aggression(theirs);
  const known = theirs.length > 0;
  const score = (plan: Tempo, rank: number) => {
    let s = rank === 0 ? 1 : 0.7;
    if (map?.favours.includes(plan)) s += 0.25;
    if (map?.hinders.includes(plan)) s -= 0.35;
    if (!known) return s;
    // A 2nd TC is the most exposed to early hits; a fast Castle gets its defences sooner.
    if (plan === "boom") s -= 0.7 * aggr;
    if (plan === "fastCastle") s -= 0.3 * aggr;
    if (plan === "rush" || plan === "pressure") s += 0.5 * (1 - aggr);
    if (plan === "pressure") s += 0.2 * aggr;
    return s;
  };
  const best = (c: string, filter: (r: Role) => boolean = () => true) => {
    const opts = plansHere(c, ours.length, theirs).map((p, i) => ({ p, s: score(p, i) })).filter((o) => filter(o.p));
    return opts.sort((a, b) => b.s - a.s)[0];
  };
  const out = ours.map((c) => best(c)!.p);
  const byTeam = ours.map(() => false);
  if (ours.length >= 2 && !out.some((r) => EARLY_ROLES.has(r))) {
    // Nobody hits early: the civ with the best early option protects the others.
    const early = ours.map((c, i) => ({ i, o: best(c, (r) => EARLY_ROLES.has(r)) })).filter((x) => x.o);
    const pick = early.sort((a, b) => b.o!.s - a.o!.s)[0];
    out[pick ? pick.i : 0] = pick ? pick.o!.p : "pressure";
    byTeam[pick ? pick.i : 0] = true;
  }
  if (ours.length >= 3 && out.every((r) => EARLY_ROLES.has(r))) {
    // Everybody hits early: the civ with the best greedy option booms behind them.
    // On equal plans, the civ that peaks latest booms (Chinese, spike 4), and the early civs keep hitting
    // (Jeanne d'Arc, spike 2, stays on her aggressive Feudal: Martin, 16/12).
    const late = (c: string) => 0.1 * (profile(c).spike - 2) + (EARLY_ROLES.has(profile(c).tempo) ? 0 : 0.1);
    const greedy = ours.map((c, i) => ({ i, o: best(c, (r) => !EARLY_ROLES.has(r)), late: late(c) })).filter((x) => x.o);
    const pick = greedy.sort((a, b) => b.o!.s + b.late - (a.o!.s + a.late))[0];
    if (pick) {
      out[pick.i] = pick.o!.p;
      byTeam[pick.i] = true;
    }
  }
  return { roles: out, byTeam };
}

/** Pocket players are the safest to boom or trade; flank players hold the first fights. */
function positions(civs: string[], rs: Role[]): (Position | null)[] {
  if (civs.length < 3) return civs.map(() => null);
  const pockets = civs.length - 2;
  const order = civs
    .map((c, i) => ({ i, s: POCKET_SCORE[rs[i]] + (profile(c).trade ? 1 : 0) }))
    .sort((a, b) => b.s - a.s);
  const out: Position[] = civs.map(() => "flank");
  order.slice(0, pockets).forEach(({ i }) => (out[i] = "pocket"));
  return out;
}

const AGES = [2, 3, 4] as const;
/** Without the unit data (tests, data.aoe4world down): the knowledge base's usual army. */
const usualArmy = (civ: string): AgeArmy[] =>
  AGES.map((age) => ({ age, units: (CIV_ARMY[civ]?.[age === 2 ? 2 : 3] ?? []).map((id, i) => ({ id, why: i === 0 ? "core" : "backbone", against: [], share: null, duty: false })) }));

export function teamPlan(model: TeamModel, ours: string[], theirs: string[] = [], data?: ArmyData, map?: MapPlans): TeamPlan {
  const { roles: rs, byTeam } = roles(ours, theirs, map);
  const built = data ? teamArmies(ours, theirs, data, CIV_ARMY) : { ours: ours.map(usualArmy), theirs: theirs.map(usualArmy) };
  const pos = positions(ours, rs);
  const players: PlayerPlan[] = ours.map((civ, i) => ({
    civ,
    role: rs[i],
    usual: rs[i] !== plansHere(civ, ours.length, theirs)[0] ? plansHere(civ, ours.length, theirs)[0] : null,
    usualWhy: rs[i] === plansHere(civ, ours.length, theirs)[0] ? null : byTeam[i] ? "team" : "matchup",
    position: pos[i],
    timings: TIMINGS[rs[i]],
    armies: built.ours[i],
  }));
  const theirPlan = (civ: string) => plansHere(civ, theirs.length, ours)[0];
  const enemies: PlayerPlan[] = theirs.map((civ, i) => ({
    civ,
    role: theirPlan(civ),
    usual: null,
    usualWhy: null,
    position: null,
    timings: TIMINGS[theirPlan(civ)],
    armies: built.theirs[i],
  }));

  const team: Line[] = [];
  const spike = (civs: string[]) => Math.round(civs.reduce((s, c) => s + profile(c).spike, 0) / civs.length) as 2 | 3 | 4;
  const ourSpike = spike(ours);
  team.push({ key: "spike", values: { age: ourSpike } });

  const armies = new Set(ours.flatMap((c) => profile(c).army));
  if (ours.length >= 2) {
    if (!armies.has("archer") && !armies.has("gun")) team.push({ key: "noRanged" });
    if (!armies.has("cav")) team.push({ key: "noCav" });
    if (!armies.has("inf") && !armies.has("elephant")) team.push({ key: "noFront" });
  }
  const traders = ours.filter((c) => profile(c).trade);
  if (ours.length >= 3 && traders.length) team.push({ key: "trade", values: { civs: [traders.find((c) => pos[ours.indexOf(c)] === "pocket") ?? traders[0]] } });
  else if (ours.length >= 3) team.push({ key: "noTrade" });

  const pairs = pairsOf(ours)
    .map(([a, b]) => ({ a, b, ...model.synergy(a, b) }))
    .filter((p) => p.games >= 10)
    .sort((x, y) => y.value - x.value);
  if (pairs[0] && pairs[0].value > 0.05) team.push({ key: "bestPair", values: { civs: [pairs[0].a, pairs[0].b], winRate: Math.round(pairs[0].winRate ?? 50), games: pairs[0].games } });
  const worst = pairs[pairs.length - 1];
  if (worst && worst !== pairs[0] && worst.value < -0.05) team.push({ key: "weakPair", values: { civs: [worst.a, worst.b], winRate: Math.round(worst.winRate ?? 50), games: worst.games } });

  const enemy: Line[] = [];
  if (theirs.length) {
    const rushers = theirs.filter((c) => theirPlan(c) === "rush");
    if (rushers.length) enemy.push({ key: "rush", values: { civs: rushers } });
    const pressers = theirs.filter((c) => theirPlan(c) === "pressure");
    if (pressers.length) enemy.push({ key: "pressure", values: { civs: pressers } });
    const greedy = theirs.filter((c) => !EARLY_ROLES.has(theirPlan(c)));
    if (greedy.length === theirs.length) enemy.push({ key: "greedy", values: { civs: greedy } });
    const theirSpike = spike(theirs);
    enemy.push({ key: ourSpike < theirSpike ? "hitEarly" : ourSpike > theirSpike ? "holdEarly" : "sameSpike", values: { age: theirSpike } });

    const counts = new Map<Army, number>();
    for (const c of theirs) for (const a of profile(c).army) counts.set(a, (counts.get(a) ?? 0) + 1);
    const main = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, ours.length === 1 ? 1 : 2);
    for (const [army] of main) {
      const { counter, by } = ANSWER[army];
      const who = ours.filter((c) => profile(c).army.some((a) => by.includes(a)));
      enemy.push({ key: "answer", values: { army, counter, civs: who.length ? who : ours } });
    }
    if (ours.length >= 2 && theirs.some((c) => profile(c).trade) && armies.has("cav")) enemy.push({ key: "raidTrade", values: { civs: ours.filter((c) => profile(c).army.includes("cav")) } });
  }

  return { players, enemies, team, enemy, chance: winChance(model, ours, theirs) };
}
