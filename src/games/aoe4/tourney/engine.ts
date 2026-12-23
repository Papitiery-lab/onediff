/**
 * Tournament formats for AoE IV (Martin, 22/12: "tous les types de tournois... des arbres qui se génèrent"): single and
 * double elimination, groups then a bracket, Swiss rounds, round robin.
 *
 * Pure: the whole board (every match, who plays it, the tables, the champion) is computed again from the entrants in
 * seed order and the scores entered so far. Nothing else is stored, so a corrected score can never leave a stale tree.
 * Entrants are their index in the seed list (0 = first seed).
 */

export const KINDS = ["single", "double", "groups", "swiss", "roundrobin"] as const;
export type Kind = (typeof KINDS)[number];
export const MIN_ENTRANTS: Record<Kind, number> = { single: 2, double: 4, groups: 4, swiss: 4, roundrobin: 3 };
export const MAX_ENTRANTS: Record<Kind, number> = { single: 64, double: 64, groups: 64, swiss: 64, roundrobin: 12 };

export type Config = {
  kind: Kind;
  /** Single elimination and the bracket after groups: a match between the two losers of the semi-finals. */
  thirdPlace?: boolean;
  /** Groups: how many (default: groups of about 4), and how many of each go through (1 or 2). */
  groups?: number;
  qualify?: 1 | 2;
  /** Swiss: rounds played (default: enough to leave one unbeaten entrant). */
  rounds?: number;
};

export type Score = [number, number];
/** Scores entered so far, by match id, in the order the match lists its two entrants. */
export type Results = Record<string, Score>;

/** Who plays in a match: an entrant, the winner or loser of another match, a place in a group, or nobody (a bye). */
export type Slot = { e: number } | { from: string; take: "W" | "L" } | { group: number; rank: number } | null;
/** W winners bracket (or the only bracket), L losers bracket, F grand final, T third place, G group, S Swiss, R round robin. */
export type Stage = "W" | "L" | "F" | "T" | "G" | "S" | "R";

export type Match = {
  id: string;
  stage: Stage;
  round: number;
  index: number;
  group?: number;
  slots: [Slot, Slot];
  /** The entrants once known. */
  entrants: [number | null, number | null];
  score: Score | null;
  winner: number | null;
  loser: number | null;
  /** wait: someone is not known yet; ready: to be played; done: played; bye: one entrant, who goes through; void: nobody. */
  status: "wait" | "ready" | "done" | "bye" | "void";
};

export type Row = { e: number; played: number; wins: number; losses: number; gamesFor: number; gamesAgainst: number; buchholz: number };
export type Table = { group?: number; rows: Row[]; complete: boolean };

export type Board = {
  kind: Kind;
  matches: Match[];
  tables: Table[];
  /** The match that decides the title, when the format has one. */
  finalId: string | null;
  champion: number | null;
  /** Swiss: rounds planned (matches of the later rounds appear as each round ends). */
  rounds: number;
};

const pow2 = (n: number) => 2 ** Math.ceil(Math.log2(Math.max(2, n)));

/** Bracket positions of the seeds: 1 meets the last, and the two best can only meet in the final. */
export function seedOrder(size: number): number[] {
  let order = [0, 1];
  while (order.length < size) order = order.flatMap((s) => [s, 2 * order.length - 1 - s]);
  return order;
}

type Spec = Pick<Match, "id" | "stage" | "round" | "index" | "group" | "slots">;
const spec = (stage: Stage, round: number, index: number, a: Slot, b: Slot, prefix = stage as string, group?: number): Spec => ({ id: `${prefix}${round}-${index + 1}`, stage, round, index, group, slots: [a, b] });
const from = (id: string, take: "W" | "L" = "W"): Slot => ({ from: id, take });

/** A knockout bracket over `seeds` (slots in seed order); ids start with `prefix`. Returns the specs and the final's id. */
function bracket(seeds: Slot[], prefix: string, thirdPlace: boolean): { specs: Spec[]; finalId: string; size: number } {
  const size = pow2(seeds.length);
  const order = seedOrder(size);
  const specs: Spec[] = [];
  for (let i = 0; i < size / 2; i++) specs.push(spec("W", 1, i, seeds[order[2 * i]] ?? null, seeds[order[2 * i + 1]] ?? null, prefix));
  let round = 1;
  for (let count = size / 4; count >= 1; count /= 2) {
    round++;
    for (let i = 0; i < count; i++) specs.push(spec("W", round, i, from(`${prefix}${round - 1}-${2 * i + 1}`), from(`${prefix}${round - 1}-${2 * i + 2}`), prefix));
  }
  if (thirdPlace && round >= 2) specs.push({ id: `${prefix}T`, stage: "T", round, index: 0, slots: [from(`${prefix}${round - 1}-1`, "L"), from(`${prefix}${round - 1}-2`, "L")] });
  return { specs, finalId: `${prefix}${round}-1`, size };
}

/** The losers bracket and the grand final on top of a winners bracket of `size` places. */
function losersBracket(size: number): { specs: Spec[]; finalId: string } {
  const k = Math.log2(size);
  const specs: Spec[] = [];
  for (let i = 0; i < size / 4; i++) specs.push(spec("L", 1, i, from(`W1-${2 * i + 1}`, "L"), from(`W1-${2 * i + 2}`, "L")));
  let round = 1;
  for (let r = 2; r <= k; r++) {
    const count = size / 2 ** r;
    round++;
    // The losers of this winners round come in the opposite order, so two entrants who just met are kept apart.
    for (let i = 0; i < count; i++) specs.push(spec("L", round, i, from(`L${round - 1}-${i + 1}`), from(`W${r}-${count - i}`, "L")));
    if (r < k) {
      round++;
      for (let i = 0; i < count / 2; i++) specs.push(spec("L", round, i, from(`L${round - 1}-${2 * i + 1}`), from(`L${round - 1}-${2 * i + 2}`)));
    }
  }
  specs.push({ id: "F1-1", stage: "F", round: 1, index: 0, slots: [from(`W${k}-1`), from(`L${round}-1`)] });
  return { specs, finalId: "F1-1" };
}

/** Everyone meets everyone once (circle method). `prefix` and `group` tell groups apart. */
function roundRobin(entrants: number[], stage: Stage, prefix: string, group?: number): Spec[] {
  const list: (number | null)[] = entrants.length % 2 ? [...entrants, null] : [...entrants];
  const n = list.length;
  const specs: Spec[] = [];
  for (let r = 0; r < n - 1; r++) {
    let index = 0;
    for (let i = 0; i < n / 2; i++) {
      const [a, b] = [list[i], list[n - 1 - i]];
      // The entrant left over in an odd group rests this round: no match.
      if (a !== null && b !== null) specs.push(spec(stage, r + 1, index++, { e: Math.min(a, b) }, { e: Math.max(a, b) }, prefix, group));
    }
    list.splice(1, 0, list.pop()!);
  }
  return specs;
}

/** Groups by the snake: 1 2 3 / 6 5 4 / 7 8 9, so the best seeds are spread. */
export function groupsOf(n: number, count: number): number[][] {
  const groups: number[][] = [...Array(count)].map(() => []);
  for (let e = 0; e < n; e++) {
    const row = Math.floor(e / count);
    const col = e % count;
    groups[row % 2 ? count - 1 - col : col].push(e);
  }
  return groups;
}
export const defaultGroups = (n: number) => Math.max(1, Math.round(n / 4));
export const defaultSwissRounds = (n: number) => Math.max(1, Math.ceil(Math.log2(Math.max(2, n))));

function table(entrants: number[], matches: Match[], group?: number): Table {
  const rows = new Map<number, Row>(entrants.map((e) => [e, { e, played: 0, wins: 0, losses: 0, gamesFor: 0, gamesAgainst: 0, buchholz: 0 }]));
  for (const m of matches) {
    if (m.status === "bye" && m.winner !== null) rows.get(m.winner)!.wins++;
    if (m.status !== "done" || !m.score) continue;
    m.entrants.forEach((e, side) => {
      const row = rows.get(e!)!;
      row.played++;
      row.gamesFor += m.score![side];
      row.gamesAgainst += m.score![1 - side];
      if (m.winner === e) row.wins++;
      else row.losses++;
    });
  }
  // Buchholz: the wins of the opponents met, which tells apart two entrants on the same score in Swiss rounds.
  for (const m of matches) {
    if (m.status !== "done") continue;
    const [a, b] = m.entrants as [number, number];
    rows.get(a)!.buchholz += rows.get(b)!.wins;
    rows.get(b)!.buchholz += rows.get(a)!.wins;
  }
  const sorted = [...rows.values()].sort(
    (x, y) => y.wins - x.wins || y.buchholz - x.buchholz || y.gamesFor - y.gamesAgainst - (x.gamesFor - x.gamesAgainst) || y.gamesFor - x.gamesFor || x.e - y.e,
  );
  return { group, rows: sorted, complete: matches.length > 0 && matches.every((m) => m.status === "done" || m.status === "bye" || m.status === "void") };
}

/** Plays the specs in order: who is in each match, and what the scores entered make of it. */
function play(specs: Spec[], results: Results, done: Map<string, Match>, place: (group: number, rank: number) => number | null = () => null): Match[] {
  const out: Match[] = [];
  for (const s of specs) {
    // undefined: not known yet; null: nobody will come.
    const who = s.slots.map((slot): number | null | undefined => {
      if (slot === null) return null;
      if ("e" in slot) return slot.e;
      if ("group" in slot) return place(slot.group, slot.rank) ?? undefined;
      const m = done.get(slot.from);
      if (!m || m.status === "wait" || m.status === "ready") return undefined;
      return slot.take === "W" ? m.winner : m.loser;
    });
    const [a, b] = who;
    const m: Match = { ...s, entrants: [a ?? null, b ?? null], score: null, winner: null, loser: null, status: "wait" };
    if (a === undefined || b === undefined) m.status = "wait";
    else if (a === null && b === null) m.status = "void";
    else if (a === null || b === null) [m.status, m.winner] = ["bye", a ?? b];
    else {
      const score = results[s.id];
      if (score && score[0] !== score[1]) {
        m.status = "done";
        m.score = [score[0], score[1]];
        [m.winner, m.loser] = score[0] > score[1] ? [a, b] : [b, a];
      } else m.status = "ready";
    }
    done.set(m.id, m);
    out.push(m);
  }
  return out;
}

/** Swiss pairing of one round: neighbours in the standings, never twice the same opponent when it can be avoided. */
function swissPairs(order: number[], met: Set<string>): [number, number][] | null {
  const key = (a: number, b: number) => `${Math.min(a, b)}-${Math.max(a, b)}`;
  const solve = (left: number[], allowRematch: boolean): [number, number][] | null => {
    if (left.length === 0) return [];
    const [first, ...rest] = left;
    for (let i = 0; i < rest.length; i++) {
      if (!allowRematch && met.has(key(first, rest[i]))) continue;
      const tail = solve([...rest.slice(0, i), ...rest.slice(i + 1)], allowRematch);
      if (tail) return [[first, rest[i]], ...tail];
    }
    return null;
  };
  return solve(order, false) ?? solve(order, true);
}

function swiss(n: number, rounds: number, results: Results): { matches: Match[]; table: Table } {
  const all = [...Array(n).keys()];
  const done = new Map<string, Match>();
  const matches: Match[] = [];
  const met = new Set<string>();
  const hadBye = new Set<number>();
  for (let r = 1; r <= rounds; r++) {
    const standing = table(all, matches).rows.map((row) => row.e);
    // Round 1: the top half meets the bottom half (1 vs 5, 2 vs 6…), as chess does.
    const order = r === 1 ? all : standing;
    let bye: number | null = null;
    if (n % 2) {
      bye = [...order].reverse().find((e) => !hadBye.has(e)) ?? order[order.length - 1];
      hadBye.add(bye);
    }
    const playing = order.filter((e) => e !== bye);
    const pairs: [number, number][] = r === 1 ? playing.slice(0, playing.length / 2).map((e, i) => [e, playing[playing.length / 2 + i]]) : (swissPairs(playing, met) ?? []);
    const specs = pairs.map(([a, b], i) => spec("S", r, i, { e: a }, { e: b }));
    if (bye !== null) specs.push(spec("S", r, specs.length, { e: bye }, null));
    for (const [a, b] of pairs) met.add(`${Math.min(a, b)}-${Math.max(a, b)}`);
    const played = play(specs, results, done);
    matches.push(...played);
    // The next round is drawn from the standings: it waits for every score of this one.
    if (played.some((m) => m.status === "ready")) break;
  }
  return { matches, table: table(all, matches) };
}

/** The whole tournament from its entrants (count, in seed order) and the scores entered so far. */
export function compute(config: Config, n: number, results: Results): Board {
  const done = new Map<string, Match>();
  const all = [...Array(n).keys()];
  const seeds: Slot[] = all.map((e) => ({ e }));
  if (config.kind === "single") {
    const b = bracket(seeds, "W", !!config.thirdPlace);
    const matches = play(b.specs, results, done);
    return { kind: config.kind, matches, tables: [], finalId: b.finalId, champion: done.get(b.finalId)?.winner ?? null, rounds: 0 };
  }
  if (config.kind === "double") {
    const b = bracket(seeds, "W", false);
    const l = losersBracket(b.size);
    const matches = play([...b.specs, ...l.specs], results, done);
    return { kind: config.kind, matches, tables: [], finalId: l.finalId, champion: done.get(l.finalId)?.winner ?? null, rounds: 0 };
  }
  if (config.kind === "roundrobin") {
    const matches = play(roundRobin(all, "R", "R"), results, done);
    const t = table(all, matches);
    return { kind: config.kind, matches, tables: [t], finalId: null, champion: t.complete ? t.rows[0].e : null, rounds: 0 };
  }
  if (config.kind === "swiss") {
    const rounds = Math.min(Math.max(1, config.rounds ?? defaultSwissRounds(n)), Math.max(1, n - 1));
    const s = swiss(n, rounds, results);
    const complete = s.matches.some((m) => m.round === rounds) && s.table.complete;
    return { kind: config.kind, matches: s.matches, tables: [{ ...s.table, complete }], finalId: null, champion: complete ? s.table.rows[0].e : null, rounds };
  }
  // Groups, then a bracket between the best of each group.
  const count = Math.min(Math.max(1, config.groups ?? defaultGroups(n)), Math.floor(n / 2));
  const groups = groupsOf(n, count);
  const qualify = Math.min(config.qualify ?? 2, Math.min(...groups.map((g) => g.length)) - 1 || 1) as 1 | 2;
  const groupMatches = groups.flatMap((g, i) => play(roundRobin(g, "G", `G${i + 1}R`, i), results, done));
  const tables = groups.map((g, i) => table(g, groupMatches.filter((m) => m.group === i), i));
  // First of each group, then the seconds shifted by one group: A1 meets B2, B1 meets C2… never the entrant they just played.
  const places: Slot[] = [...groups.map((_, i) => ({ group: i, rank: 0 }))];
  if (qualify === 2) for (let j = 0; j < count; j++) places.push({ group: (count - j) % count, rank: 1 });
  const b = bracket(places, "P", !!config.thirdPlace);
  const playoff = play(b.specs, results, done, (group, rank) => (tables[group].complete ? (tables[group].rows[rank]?.e ?? null) : null));
  return { kind: config.kind, matches: [...groupMatches, ...playoff], tables, finalId: b.finalId, champion: done.get(b.finalId)?.winner ?? null, rounds: 0 };
}

/** Matches that take an entrant from this one. */
const fedBy = (board: Board, id: string) => board.matches.filter((m) => m.slots.some((s) => s !== null && "from" in s && s.from === id));

/**
 * Can this match's score still be entered or changed? Not once a match that depends on it has been played: the organizer
 * corrects the later match first, so no result ever rests on a pairing that no longer exists.
 */
export function canEdit(board: Board, id: string): boolean {
  const m = board.matches.find((x) => x.id === id);
  if (!m || (m.status !== "ready" && m.status !== "done")) return false;
  if (m.stage === "G") return !board.matches.some((x) => x.id.startsWith("P") && x.status === "done");
  if (m.stage === "S") return !board.matches.some((x) => x.stage === "S" && x.round > m.round && x.status === "done");
  if (m.stage === "R") return true;
  const blocked = (x: Match): boolean => fedBy(board, x.id).some((c) => c.status === "done" || ((c.status === "bye" || c.status === "void") && blocked(c)));
  return !blocked(m);
}

/** A score a series of this length can end on: the winner has the wins needed, the loser fewer. */
export function validScore(score: Score, bestOf: number): boolean {
  const need = Math.ceil(bestOf / 2);
  const [a, b] = score;
  return Number.isInteger(a) && Number.isInteger(b) && a >= 0 && b >= 0 && a !== b && Math.max(a, b) === need && Math.min(a, b) < need;
}
