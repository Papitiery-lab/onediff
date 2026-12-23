/**
 * AoE IV draft between two 1DIFF accounts (Martin, 22/12), the way tournaments draft on aoe2cm: maps banned then
 * picked in turn (the last map is a random decider), civilizations banned in turn, then for each game both players
 * pick 2 civilizations in secret, both snipe one of the other's two, and the one left is played. Scores are entered
 * game by game (BO1 to BO9): a game counts once both players report the same winner.
 *
 * Teams (2v2, 3v3, Martin 22/12): each side is a team drafted by its captain. Per game a team picks one civ more than it
 * has players, the other team snipes one, and the team plays the rest (one civ per player).
 *
 * Pure: the room's whole state is this JSON, saved in the database at each move, so a reload or a redeploy loses
 * nothing. Time limits are checked when someone asks (tick): no timer runs on the server.
 */

export type Side = 0 | 1;
export const FORMATS = [1, 3, 5, 7, 9] as const;
export type Format = (typeof FORMATS)[number];
export const TEAM_SIZES = [1, 2, 3] as const;
export type TeamSize = (typeof TEAM_SIZES)[number];

export type Step = { kind: "mapBan" | "mapPick" | "civBan"; side: Side };
export type Game = {
  map: string;
  picks: [string[] | null, string[] | null];
  snipes: [string | null, string | null];
  /** 1v1: civilization each side plays, once both snipes are in. */
  civs: [string, string] | null;
  /** Teams: civilizations each team plays (one per player), once both snipes are in. */
  lineups?: [string[], string[]];
  reports: [Side | null, Side | null];
  winner: Side | null;
};
export type LogEntry = { side: Side | null; kind: Step["kind"] | "decider"; value: string; auto?: boolean };

export type DraftState = {
  v: 1;
  format: Format;
  /** Players per side; missing in rooms made before teams (1v1). */
  teamSize?: TeamSize;
  /** Seconds per choice, 0 for none. */
  timer: number;
  mapPool: string[];
  civPool: string[];
  steps: Step[];
  stepIndex: number;
  mapBans: [string[], string[]];
  /** Maps in play order: picks in turn, then the decider. */
  maps: string[];
  civBans: [string[], string[]];
  games: Game[];
  /** Guest joined: the draft starts. */
  started: boolean;
  /** Epoch ms when the current choice times out, null without a timer or while nothing is timed. */
  deadline: number | null;
  log: LogEntry[];
};

export type Action =
  | { type: "map"; value: string }
  | { type: "civBan"; value: string }
  | { type: "pick2"; values: string[] }
  | { type: "snipe"; value: string }
  | { type: "report"; winner: Side };

export const winsNeeded = (format: Format) => Math.ceil(format / 2);
export const other = (s: Side): Side => (s === 0 ? 1 : 0);

/** Map bans per player: up to 2, fewer when the pool is small. */
export const mapBansEach = (pool: number, format: Format) => Math.max(0, Math.min(2, Math.floor((pool - format) / 2)));
export const civBansEach = (format: Format) => (format <= 3 ? 1 : 2);
/** Civilization bans a host may choose for each side (Martin, 23/12), instead of the rule above. */
export const CIV_BAN_CHOICES = [0, 1, 2, 3, 4] as const;
export const teamSizeOf = (s: Pick<DraftState, "teamSize">): TeamSize => s.teamSize ?? 1;
/** Civilizations a side picks in secret per game: one more than its players. */
export const pickCount = (s: Pick<DraftState, "teamSize">) => teamSizeOf(s) + 1;
/** What a side plays in a game, once both snipes are in (empty before). */
export const lineup = (g: Pick<Game, "civs" | "lineups">, side: Side): string[] => g.lineups?.[side] ?? (g.civs ? [g.civs[side]] : []);

export function createDraft(opts: { format: Format; timer: number; mapPool: string[]; civPool: string[]; teamSize?: TeamSize; civBans?: number | null }): DraftState {
  const { format } = opts;
  const teamSize: TeamSize = (TEAM_SIZES as readonly number[]).includes(opts.teamSize ?? 1) ? (opts.teamSize ?? 1) : 1;
  const mapPool = [...new Set(opts.mapPool)];
  if (mapPool.length < format) throw new Error("pool");
  const steps: Step[] = [];
  const mb = mapBansEach(mapPool.length, format);
  for (let i = 0; i < mb * 2; i++) steps.push({ kind: "mapBan", side: (i % 2) as Side });
  for (let i = 0; i < format - 1; i++) steps.push({ kind: "mapPick", side: (i % 2) as Side });
  // The host's choice, or 1 each up to BO3 and 2 each beyond.
  const cb = (CIV_BAN_CHOICES as readonly number[]).includes(opts.civBans ?? -1) ? opts.civBans! : civBansEach(format);
  for (let i = 0; i < cb * 2; i++) steps.push({ kind: "civBan", side: (i % 2) as Side });
  return {
    v: 1, format, ...(teamSize > 1 ? { teamSize } : {}), timer: Math.max(0, Math.min(300, Math.round(opts.timer))), mapPool, civPool: [...new Set(opts.civPool)], steps, stepIndex: 0,
    mapBans: [[], []], maps: [], civBans: [[], []], games: [], started: false, deadline: null, log: [],
  };
}

// ---------- Reading the state ----------

export const wins = (s: DraftState): [number, number] => [0, 1].map((side) => s.games.filter((g) => g.winner === side).length) as [number, number];
export function seriesWinner(s: DraftState): Side | null {
  const w = wins(s);
  const need = winsNeeded(s.format);
  return w[0] >= need ? 0 : w[1] >= need ? 1 : null;
}
const currentGame = (s: DraftState) => (s.stepIndex >= s.steps.length && seriesWinner(s) === null ? s.games.find((g) => g.winner === null) ?? null : null);

export type Phase =
  | { kind: "waiting" }
  | { kind: "step"; step: Step }
  | { kind: "pick2"; game: number }
  | { kind: "snipe"; game: number }
  | { kind: "report"; game: number }
  | { kind: "done"; winner: Side | null };

export function phase(s: DraftState): Phase {
  if (!s.started) return { kind: "waiting" };
  if (s.stepIndex < s.steps.length) return { kind: "step", step: s.steps[s.stepIndex] };
  const g = currentGame(s);
  if (!g) return { kind: "done", winner: seriesWinner(s) };
  const i = s.games.indexOf(g);
  if (!g.picks[0] || !g.picks[1]) return { kind: "pick2", game: i };
  if (g.snipes[0] === null || g.snipes[1] === null) return { kind: "snipe", game: i };
  return { kind: "report", game: i };
}

export const availableMaps = (s: DraftState) => s.mapPool.filter((m) => !s.mapBans[0].includes(m) && !s.mapBans[1].includes(m) && !s.maps.includes(m));
const banned = (s: DraftState) => new Set([...s.civBans[0], ...s.civBans[1]]);
export const availableBans = (s: DraftState) => s.civPool.filter((c) => !banned(s).has(c));
/**
 * Civilizations a side may pick for the next game: not banned, and in 1v1 not one this side already played. Teams may play a
 * civ again (3 civs a game over a BO9 would empty the pool).
 */
export function availablePicks(s: DraftState, side: Side): string[] {
  if (teamSizeOf(s) > 1) return s.civPool.filter((c) => !banned(s).has(c));
  const played = new Set(s.games.filter((g) => g.winner !== null).flatMap((g) => lineup(g, side)));
  return s.civPool.filter((c) => !banned(s).has(c) && !played.has(c));
}

// ---------- Moves ----------

export class DraftError extends Error {}

function startTimer(s: DraftState, now: number): DraftState {
  const p = phase(s);
  const timed = p.kind === "step" || p.kind === "pick2" || p.kind === "snipe";
  return { ...s, deadline: timed && s.timer > 0 ? now + s.timer * 1000 : null };
}

/** As soon as the map picks are over, the decider is drawn among the maps left and the games are laid out (before civ bans). */
function afterSteps(s: DraftState, rand: () => number): DraftState {
  if (s.games.length || s.steps.slice(s.stepIndex).some((st) => st.kind !== "civBan")) return s;
  let maps = s.maps;
  const log = [...s.log];
  if (maps.length < s.format) {
    const left = availableMaps(s);
    const decider = left[Math.floor(rand() * left.length)];
    maps = [...maps, decider];
    log.push({ side: null, kind: "decider", value: decider });
  }
  const games: Game[] = maps.map((map) => ({ map, picks: [null, null], snipes: [null, null], civs: null, reports: [null, null], winner: null }));
  return { ...s, maps, games, log };
}

export function join(s: DraftState, now: number, rand: () => number = Math.random): DraftState {
  if (s.started) return s;
  return startTimer(afterSteps({ ...s, started: true }, rand), now);
}

export function apply(s: DraftState, side: Side, a: Action, now: number, rand: () => number = Math.random, auto = false): DraftState {
  const p = phase(s);
  if (p.kind === "step") {
    const { step } = p;
    if (step.side !== side) throw new DraftError("turn");
    const value = (a as { value?: string }).value ?? "";
    let next: DraftState;
    if (step.kind === "mapBan" || step.kind === "mapPick") {
      if (a.type !== "map" || !availableMaps(s).includes(value)) throw new DraftError("map");
      next = step.kind === "mapBan"
        ? { ...s, mapBans: side === 0 ? [[...s.mapBans[0], value], s.mapBans[1]] : [s.mapBans[0], [...s.mapBans[1], value]] }
        : { ...s, maps: [...s.maps, value] };
    } else {
      if (a.type !== "civBan" || !availableBans(s).includes(value)) throw new DraftError("civ");
      next = { ...s, civBans: side === 0 ? [[...s.civBans[0], value], s.civBans[1]] : [s.civBans[0], [...s.civBans[1], value]] };
    }
    next = { ...next, stepIndex: s.stepIndex + 1, log: [...s.log, { side, kind: step.kind, value, auto }] };
    return startTimer(afterSteps(next, rand), now);
  }
  if (p.kind === "pick2" || p.kind === "snipe" || p.kind === "report") {
    const games = s.games.map((g) => ({ ...g, picks: [...g.picks] as Game["picks"], snipes: [...g.snipes] as Game["snipes"], reports: [...g.reports] as Game["reports"] }));
    const g = games[p.game];
    if (p.kind === "pick2") {
      const values = a.type === "pick2" ? [...new Set(a.values)] : [];
      const ok = availablePicks(s, side);
      if (values.length !== pickCount(s) || values.some((v) => !ok.includes(v))) throw new DraftError("pick2");
      if (g.picks[side]) throw new DraftError("done");
      g.picks[side] = values;
      // Both in: the snipe starts, with a fresh timer.
      return g.picks[0] && g.picks[1] ? startTimer({ ...s, games }, now) : { ...s, games };
    }
    if (p.kind === "snipe") {
      if (a.type !== "snipe" || !g.picks[other(side)]!.includes(a.value)) throw new DraftError("snipe");
      if (g.snipes[side] !== null) throw new DraftError("done");
      g.snipes[side] = a.value;
      if (g.snipes[0] !== null && g.snipes[1] !== null) {
        // My snipe removes one of the opponent's picks: each side plays what the other left.
        const keep = (sd: Side) => g.picks[sd]!.filter((c) => c !== g.snipes[other(sd)]);
        if (teamSizeOf(s) > 1) g.lineups = [keep(0), keep(1)];
        else g.civs = [keep(0)[0], keep(1)[0]];
        return { ...s, games, deadline: null };
      }
      return { ...s, games };
    }
    if (a.type !== "report" || (a.winner !== 0 && a.winner !== 1)) throw new DraftError("report");
    g.reports[side] = a.winner;
    if (g.reports[0] !== null && g.reports[0] === g.reports[1]) {
      g.winner = g.reports[0];
      return startTimer({ ...s, games }, now);
    }
    return { ...s, games };
  }
  throw new DraftError("phase");
}

/** Applies what timed out: a random valid choice for whoever has not chosen (like aoe2cm). */
export function tick(s: DraftState, now: number, rand: () => number = Math.random): DraftState {
  let cur = s;
  for (let guard = 0; guard < 50 && cur.deadline !== null && now >= cur.deadline; guard++) {
    const p = phase(cur);
    const at = cur.deadline;
    const pick = <T,>(xs: T[]) => xs[Math.floor(rand() * xs.length)];
    if (p.kind === "step") {
      const a: Action = p.step.kind === "civBan" ? { type: "civBan", value: pick(availableBans(cur)) } : { type: "map", value: pick(availableMaps(cur)) };
      cur = apply(cur, p.step.side, a, at, rand, true);
    } else if (p.kind === "pick2") {
      const g = cur.games[p.game];
      for (const side of [0, 1] as Side[]) {
        if (g.picks[side] || cur.games[p.game].picks[side]) continue;
        const pool = [...availablePicks(cur, side)];
        const values: string[] = [];
        while (values.length < pickCount(cur) && pool.length) values.push(pool.splice(Math.floor(rand() * pool.length), 1)[0]);
        cur = apply(cur, side, { type: "pick2", values }, at, rand, true);
      }
    } else if (p.kind === "snipe") {
      for (const side of [0, 1] as Side[]) {
        const g = cur.games[p.game];
        if (g.snipes[side] !== null) continue;
        cur = apply(cur, side, { type: "snipe", value: pick(g.picks[other(side)]!) }, at, rand, true);
      }
    } else cur = { ...cur, deadline: null };
    // Each timed-out choice restarts the clock from its own deadline, so a long absence plays out step by step.
  }
  return cur;
}

// ---------- What a viewer may see ----------

export type GameView = Omit<Game, "picks" | "snipes"> & {
  /** null: not chosen yet; "hidden": chosen, kept secret until both have chosen. */
  picks: [string[] | "hidden" | null, string[] | "hidden" | null];
  snipes: [string | "hidden" | null, string | "hidden" | null];
};
export type DraftView = Omit<DraftState, "games"> & { games: GameView[]; phase: Phase; wins: [number, number] };

/**
 * The state as one viewer may see it (a player, or null for a spectator): the other side's secret picks and snipes
 * stay on the server until both are in. Spectators see no more than the players.
 */
export function viewFor(s: DraftState, viewer: Side | null): DraftView {
  const games: GameView[] = s.games.map((g) => {
    const bothPicked = !!(g.picks[0] && g.picks[1]);
    const bothSniped = g.snipes[0] !== null && g.snipes[1] !== null;
    const pick = (sd: Side) => (g.picks[sd] && (bothPicked || viewer === sd) ? g.picks[sd] : g.picks[sd] ? "hidden" : null);
    const snipe = (sd: Side) => (g.snipes[sd] !== null && (bothSniped || viewer === sd) ? g.snipes[sd] : g.snipes[sd] !== null ? "hidden" : null);
    return { ...g, picks: [pick(0), pick(1)], snipes: [snipe(0), snipe(1)] };
  });
  return { ...s, games, phase: phase(s), wins: wins(s) };
}
