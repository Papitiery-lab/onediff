import type { CustomGame } from "@/games/aoe4/relic/custom-games";

/**
 * The two choices above a games history (Martin 23/12: the single row of ten modes was cut off): what kind of game, and
 * how many players. "Solo" is the ranked 1v1 ladder, so it is the same games as 1v1 and has no button of its own.
 */
export const TYPES = ["all", "rm", "qm", "custom"] as const;
export type GameType = (typeof TYPES)[number];
export const FORMATS = ["all", "1v1", "team", "2v2", "3v3", "4v4"] as const;
export type GameFormat = (typeof FORMATS)[number];
export type HistoryFilter = { type: GameType; format: GameFormat };

const SIZES = ["2v2", "3v3", "4v4"] as const;
const RANKED: Record<Exclude<GameFormat, "all">, string[]> = { "1v1": ["rm_solo"], team: ["rm_team"], "2v2": ["rm_2v2"], "3v3": ["rm_3v3"], "4v4": ["rm_4v4"] };
const QUICK: Record<Exclude<GameFormat, "all">, string[]> = { "1v1": ["qm_1v1"], team: SIZES.map((s) => `qm_${s}`), "2v2": ["qm_2v2"], "3v3": ["qm_3v3"], "4v4": ["qm_4v4"] };

/**
 * aoe4world's ladders that hold the games of a choice (it filters on one ladder per request): null for the whole
 * history in one request, an empty list when the choice holds no aoe4world game at all (custom games).
 */
export function laddersFor({ type, format }: HistoryFilter): string[] | null {
  if (type === "custom") return [];
  if (format === "all") return type === "all" ? null : type === "rm" ? [...RANKED["1v1"], ...RANKED.team] : [...QUICK["1v1"], ...QUICK.team];
  return [...(type !== "qm" ? RANKED[format] : []), ...(type !== "rm" ? QUICK[format] : [])];
}

/** The choice an address asks for. The addresses from before still work: ?mode=rm_2v2 (a profile), ?file=rm_team (My games). */
export function readFilter(sp: { type?: string; format?: string; mode?: string; file?: string }): HistoryFilter {
  const type = TYPES.find((x) => x === sp.type);
  const format = FORMATS.find((x) => x === sp.format);
  if (type || format) return { type: type ?? "all", format: format ?? "all" };
  const old = /^(rm|qm)_(solo|team|1v1|2v2|3v3|4v4)$/.exec(sp.mode ?? sp.file ?? "");
  if (!old) return { type: "all", format: "all" };
  return { type: old[1] as "rm" | "qm", format: old[2] === "solo" ? "1v1" : (old[2] as GameFormat) };
}

/** Search params of a choice: nothing for "all", so the plain address stays the whole history. */
export const filterParams = (f: HistoryFilter): { type: string | undefined; format: string | undefined } => ({
  type: f.type === "all" ? undefined : f.type,
  format: f.format === "all" ? undefined : f.format,
});

const teamSize = (g: CustomGame) => Math.max(...[...new Set(g.players.map((p) => p.team))].map((t) => g.players.filter((p) => p.team === t).length));
export function customFits(g: CustomGame, format: GameFormat): boolean {
  const n = teamSize(g);
  return format === "all" || (format === "1v1" ? n === 1 : format === "team" ? n > 1 : format === `${n}v${n}`);
}

/**
 * Games per ladder as the games lists name them, from aoe4world's modes of one or several accounts added up. Its modes
 * count a team size under "rm_2v2_elo" where the lists filter on "rm_2v2", and "rm_solo" / "rm_team" only count the
 * running season while the lists go back further: any ranked 1v1 or team game ever played opens those two.
 */
export function ladderCounts(modes: Record<string, { games_count: number }>[]): Record<string, number> {
  const counts: Record<string, number> = {};
  const add = (key: string, n: number) => (counts[key] = (counts[key] ?? 0) + n);
  for (const m of modes)
    for (const [key, { games_count: n }] of Object.entries(m)) {
      const size = /^rm_(\dv\d)_elo$/.exec(key)?.[1];
      if (!size) add(key, n);
      else if (size === "1v1") add("rm_solo", n);
      else {
        add(`rm_${size}`, n);
        add("rm_team", n);
      }
    }
  return counts;
}

/**
 * Does a choice hold at least one game? `counts` are the games per ladder (a player's modes, accounts added up). Used to
 * grey a button rather than lead to an empty list.
 */
export function hasGames(f: HistoryFilter, counts: Record<string, number>, custom: CustomGame[]): boolean {
  const mine = f.type === "all" || f.type === "custom" ? custom.some((g) => customFits(g, f.format)) : false;
  if (f.type === "custom") return mine;
  const ladders = laddersFor(f) ?? Object.keys(counts);
  return mine || ladders.some((l) => (counts[l] ?? 0) > 0);
}

/**
 * Custom games that belong on a page of the history, at their date: on the first page everything newer than the page's
 * oldest game, on later pages what falls inside the page, and on the last page everything older too.
 */
export function customOnPage(custom: CustomGame[], starts: string[], page: number, more: boolean): CustomGame[] {
  if (starts.length === 0) return page === 1 ? custom : [];
  const times = starts.map((s) => Date.parse(s) / 1000);
  const [newest, oldest] = [Math.max(...times), Math.min(...times)];
  return custom.filter((g) => (page === 1 || g.startedAt <= newest) && (!more || g.startedAt > oldest));
}
