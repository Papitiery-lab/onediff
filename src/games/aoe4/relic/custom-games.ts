import { inflateSync } from "node:zlib";
import { ALL_MAPS } from "@/games/aoe4/maps/all-maps";

/**
 * Custom games (lobbies between players) of AoE IV. aoe4world does not keep them, the game's own service does: its recent
 * match history lists about the last 10 games of each kind, custom ones included (matchtype_id 0), with the result, the
 * civilizations and the map, but none of the detail an analysis needs (Martin, 23/12: training games against Algea).
 * This file only reads an answer of that service: no network, no database.
 */

export type CustomPlayer = { profileId: number; name: string; civ: string | null; team: number; won: boolean };
export type CustomGame = {
  id: number;
  /** Unix seconds. */
  startedAt: number;
  /** Seconds. */
  duration: number;
  /** A slug of ALL_MAPS when the map is one of the game's list, else null. */
  map: string | null;
  /** The name the service gives, in the language of the player who opened the lobby: shown when `map` is null. */
  mapName: string;
  players: CustomPlayer[];
};

/** Shorter games are lobbies left at once or a test of the map. */
export const MIN_DURATION = 120;
const CUSTOM = 0;

/** The game's own civilization ids (checked on 23/12 against aoe4world on 1,100 ranked games read from both sides). */
export const CIV_BY_GAME_ID: Record<number, string> = {
  106553: "english",
  129267: "mongols",
  131384: "french",
  133008: "rus",
  134522: "holy_roman_empire",
  136150: "delhi_sultanate",
  137266: "chinese",
  199703: "abbasid_dynasty",
  2039321: "ottomans",
  2058393: "malians",
  2101234: "byzantines",
  2109886: "japanese",
  2121948: "jeanne_darc",
  2121949: "ayyubids",
  2121950: "zhu_xis_legacy",
  2121952: "order_of_the_dragon",
  5000002: "knights_templar",
  5000003: "house_of_lancaster",
  9000850: "sengoku_daimyo",
  9000860: "tughlaq_dynasty",
  9000878: "golden_horde",
  9001050: "macedonian_dynasty",
  9003910: "jin_dynasty",
  9005861: "vikings",
  9005920: "scots",
};

const squash = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
const MAP_BY_KEY = new Map(ALL_MAPS.flatMap((m) => [[squash(m.en), m.slug], [squash(m.slug), m.slug]] as [string, string][]));

type Raw = {
  id?: number;
  matchtype_id?: number;
  startgametime?: number;
  completiontime?: number;
  options?: string;
  slotinfo?: string;
  matchhistoryreportresults?: { profile_id?: number; resulttype?: number; teamid?: number; civilization_id?: number }[];
};
export type RelicHistory = { matchHistoryStats?: Raw[]; profiles?: { profile_id?: number; alias?: string }[] };

/** `options` and `slotinfo` are zlib then base64; the JSON sits after a short binary head and may end with padding. */
function unpack(blob: string | undefined): string {
  if (!blob) return "";
  try {
    return inflateSync(Buffer.from(blob, "base64")).toString("utf8");
  } catch {
    return "";
  }
}

const field = (text: string, key: string) => text.match(new RegExp(`"${key}":"([^"]*)"`))?.[1] ?? "";

/** Seats taken in the lobby, people and AI alike: an AI holds a seat (a civilization) without a result of its own. */
const seatsTaken = (slots: string) => [...slots.matchAll(/"raceID":(-?\d+)/g)].filter((m) => Number(m[1]) > 0).length;

/**
 * The custom games of an answer, newest first: games between people only (none against the AI), with at least two sides,
 * a winner, and long enough to be a game.
 */
export function customGames(history: RelicHistory): CustomGame[] {
  const names = new Map((history.profiles ?? []).map((p) => [p.profile_id, p.alias ?? ""]));
  const out: CustomGame[] = [];
  for (const m of history.matchHistoryStats ?? []) {
    if (m.matchtype_id !== CUSTOM || !m.id || !m.startgametime || !m.completiontime) continue;
    const duration = m.completiontime - m.startgametime;
    if (duration < MIN_DURATION) continue;
    const results = m.matchhistoryreportresults ?? [];
    if (results.length < 2 || results.some((r) => !r.profile_id || r.profile_id <= 0)) continue;
    const slots = unpack(m.slotinfo);
    // Unreadable seats: keep the game (the results alone name people only). Readable: every seat must be a person's.
    if (slots && seatsTaken(slots) !== results.length) continue;
    const players = results
      .map((r) => ({
        profileId: r.profile_id as number,
        name: names.get(r.profile_id) || `#${r.profile_id}`,
        civ: CIV_BY_GAME_ID[r.civilization_id ?? -1] ?? null,
        team: r.teamid ?? 0,
        won: r.resulttype === 1,
      }))
      .sort((a, b) => a.team - b.team || a.profileId - b.profileId);
    if (new Set(players.map((p) => p.team)).size < 2 || !players.some((p) => p.won) || players.every((p) => p.won)) continue;
    const options = unpack(m.options);
    const raw = field(options, "mapName");
    out.push({
      id: m.id,
      startedAt: m.startgametime,
      duration,
      map: MAP_BY_KEY.get(squash(raw)) ?? null,
      mapName: field(options, "localizedMapName") || raw,
      players,
    });
  }
  return out.sort((a, b) => b.startedAt - a.startedAt);
}

export type Training = { games: number; wins: number; latest: { game: CustomGame; won: boolean }[] };

/** One against one games of `a` against `b`, seen from `a`. */
export function trainings(games: CustomGame[], a: number, b: number): Training {
  const duels = games.filter((g) => g.players.length === 2 && g.players.some((p) => p.profileId === a) && g.players.some((p) => p.profileId === b));
  const latest = duels.map((game) => ({ game, won: game.players.find((p) => p.profileId === a)!.won }));
  return { games: latest.length, wins: latest.filter((x) => x.won).length, latest };
}

export type RecordLine = { key: string; /** Shown name (an opponent's alias, a map's name as the service gives it). */ name: string; games: number; wins: number };
export type CustomRecord = { games: number; wins: number; opponents: (RecordLine & { profileId: number })[]; civs: RecordLine[]; maps: (RecordLine & { map: string | null })[] };

/**
 * Wins and losses over custom games, each seen from the account that played it: in total, against each opponent, with
 * each civilization played and on each map. Lines sorted by games played, then by name. Kept apart from ranked figures.
 */
export function customRecord(played: { game: CustomGame; account: number }[]): CustomRecord {
  const out: CustomRecord = { games: 0, wins: 0, opponents: [], civs: [], maps: [] };
  const add = <T extends RecordLine>(list: T[], line: T, won: boolean) => {
    const at = list.find((l) => l.key === line.key) ?? (list.push(line), line);
    at.games++;
    if (won) at.wins++;
  };
  for (const { game, account } of played) {
    const me = game.players.find((p) => p.profileId === account);
    if (!me) continue;
    out.games++;
    if (me.won) out.wins++;
    for (const p of game.players) if (p.team !== me.team) add(out.opponents, { key: String(p.profileId), name: p.name, profileId: p.profileId, games: 0, wins: 0 }, me.won);
    if (me.civ) add(out.civs, { key: me.civ, name: me.civ, games: 0, wins: 0 }, me.won);
    add(out.maps, { key: game.map ?? game.mapName, name: game.mapName, map: game.map, games: 0, wins: 0 }, me.won);
  }
  const order = (a: RecordLine, b: RecordLine) => b.games - a.games || a.name.localeCompare(b.name);
  out.opponents.sort(order);
  out.civs.sort(order);
  out.maps.sort(order);
  return out;
}
