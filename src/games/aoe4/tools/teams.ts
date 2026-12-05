// Team compositions for ranked 2v2, 3v3 and 4v4: which civilizations go well together, and a
// game plan for a chosen team (roles, positions, timings, units), against a known enemy team or not.
//
// What it rests on:
// - Strength of a civ in a mode: its aoe4world win rate in that mode (all levels, current patch).
// - Synergy of two civs on the same team: a sample of recent ranked team games played by the top
//   of the team ladder (scripts/aoe4-team-sample.mjs → data/team-sample.json). The pair's win rate
//   is compared with what the two civs win apart, then pulled toward zero when there are few games.
// - Game plans: rules written from the knowledge base (build archetypes, civ styles, counters).
// Pure functions; the page passes the data in.

export type TeamMode = "rm_2v2" | "rm_3v3" | "rm_4v4";
export const TEAM_MODES: TeamMode[] = ["rm_2v2", "rm_3v3", "rm_4v4"];
export const teamSize = (mode: TeamMode) => Number(mode[3]);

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
export type TeamSample = { generatedAt: string; since: string; players: number; modes: Record<TeamMode, SampleMode> };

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
  sample: SampleMode;
};

/** `winRates`: aoe4world win rate in % per civ for the mode; civs missing from it fall back to the sample. */
export function teamModel(sample: SampleMode, winRates: Record<string, number>): TeamModel {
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
      const games = pairsOf(team).reduce((s, [a, b]) => s + model.synergy(a, b).games, 0);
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
export type PlayerPlan = { civ: string; role: Role; position: Position | null; timings: (typeof TIMINGS)[Tempo]; army: Army[] };
export type TeamPlan = {
  players: PlayerPlan[];
  /** Team notes: tempo, gaps, trade, best pair. */
  team: Line[];
  /** Against the enemy team: their threats, and who answers them. */
  enemy: Line[];
  chance: number;
};

const profile = (c: string): Profile => CIV_PROFILES[c] ?? { tempo: "boom", spike: 3, army: ["inf", "archer"], trade: false };
const POCKET_SCORE: Record<Tempo, number> = { boom: 2, fastCastle: 1.5, pressure: 0, rush: -1 };
const EARLY: Record<Tempo, number> = { rush: 3, pressure: 2, fastCastle: 0, boom: 1 };
/** What beats each kind of army, and the army kind of ours that does it best. */
const ANSWER: Record<Army, { counter: string; by: Army[] }> = {
  cav: { counter: "spears", by: ["inf", "elephant"] },
  archer: { counter: "cavAndMaa", by: ["cav", "inf"] },
  inf: { counter: "archersXbows", by: ["archer", "gun"] },
  gun: { counter: "horsemenMangonels", by: ["cav"] },
  elephant: { counter: "spearsXbows", by: ["archer", "inf"] },
  monk: { counter: "lightCav", by: ["cav"] },
};

/** Roles: each civ keeps its usual plan, but a team of boomers gets one player who protects them early. */
function roles(civs: string[]): Role[] {
  const out: Role[] = civs.map((c) => profile(c).tempo);
  if (civs.length >= 2 && !out.some((r) => r === "rush" || r === "pressure")) {
    let best = 0;
    civs.forEach((c, i) => {
      const score = (p: Profile) => (p.spike === 2 ? 2 : 0) + (p.army.includes("cav") ? 1 : 0) + EARLY[p.tempo];
      if (score(profile(c)) > score(profile(civs[best]))) best = i;
    });
    out[best] = "pressure";
  }
  return out;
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

export function teamPlan(model: TeamModel, ours: string[], theirs: string[] = []): TeamPlan {
  const rs = roles(ours);
  const pos = positions(ours, rs);
  const players: PlayerPlan[] = ours.map((civ, i) => ({ civ, role: rs[i], position: pos[i], timings: TIMINGS[rs[i]], army: profile(civ).army }));

  const team: Line[] = [];
  const spike = (civs: string[]) => Math.round(civs.reduce((s, c) => s + profile(c).spike, 0) / civs.length) as 2 | 3 | 4;
  const ourSpike = spike(ours);
  team.push({ key: "spike", values: { age: ourSpike } });

  const armies = new Set(ours.flatMap((c) => profile(c).army));
  if (!armies.has("archer") && !armies.has("gun")) team.push({ key: "noRanged" });
  if (!armies.has("cav")) team.push({ key: "noCav" });
  if (!armies.has("inf") && !armies.has("elephant")) team.push({ key: "noFront" });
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
    const rushers = theirs.filter((c) => profile(c).tempo === "rush");
    if (rushers.length) enemy.push({ key: "rush", values: { civs: rushers } });
    const pressers = theirs.filter((c) => profile(c).tempo === "pressure");
    if (pressers.length) enemy.push({ key: "pressure", values: { civs: pressers } });
    const theirSpike = spike(theirs);
    enemy.push({ key: ourSpike < theirSpike ? "hitEarly" : ourSpike > theirSpike ? "holdEarly" : "sameSpike", values: { age: theirSpike } });

    const counts = new Map<Army, number>();
    for (const c of theirs) for (const a of profile(c).army) counts.set(a, (counts.get(a) ?? 0) + 1);
    const main = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 2);
    for (const [army] of main) {
      const { counter, by } = ANSWER[army];
      const who = ours.filter((c) => profile(c).army.some((a) => by.includes(a)));
      enemy.push({ key: "answer", values: { army, counter, civs: who.length ? who : ours } });
    }
    if (theirs.some((c) => profile(c).trade) && armies.has("cav")) enemy.push({ key: "raidTrade", values: { civs: ours.filter((c) => profile(c).army.includes("cav")) } });
  }

  return { players, team, enemy, chance: winChance(model, ours, theirs) };
}
