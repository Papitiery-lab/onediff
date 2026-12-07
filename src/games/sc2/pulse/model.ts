// StarCraft II ladder data from SC2 Pulse (https://sc2pulse.nephest.com/sc2), shaped for 1DIFF pages.
// Pure functions only: the network calls are in client.ts, so these are tested with recorded answers.

export type Region = "EU" | "US" | "KR";
export const REGIONS: Region[] = ["EU", "US", "KR"];
export const isRegion = (v: unknown): v is Region => typeof v === "string" && (REGIONS as string[]).includes(v);

export type Race = "terran" | "protoss" | "zerg" | "random";
export const RACES: Race[] = ["terran", "protoss", "zerg", "random"];
export const isRace = (v: unknown): v is Race => typeof v === "string" && (RACES as string[]).includes(v);

/** SC2 Pulse league types, 0 to 6. */
export const LEAGUES = ["bronze", "silver", "gold", "platinum", "diamond", "master", "grandmaster"] as const;
export type League = (typeof LEAGUES)[number];
export const leagueOf = (type: unknown): League | null => {
  const n = Number(type);
  return Number.isInteger(n) && n >= 0 && n < LEAGUES.length ? LEAGUES[n] : null;
};

// ---------- Raw answers (only the fields we read) ----------

type RawCharacter = { id: number; name: string; region: string; realm: number; battlenetId: number };
type RawProPlayer = { proPlayer?: { id?: number | null; nickname?: string | null; name?: string | null; country?: string | null; earnings?: number | null }; proTeam?: { name?: string | null; shortName?: string | null } };
export type RawMember = {
  character: RawCharacter;
  proId?: number | null;
  proNickname?: string | null;
  proTeam?: string | null;
  proPlayer?: RawProPlayer | null;
  raceGames?: Record<string, number> | null;
};
export type RawDistinctCharacter = {
  leagueMax: number | string;
  ratingMax: number;
  totalGamesPlayed: number;
  currentStats?: { rating: number | null; gamesPlayed: number | null; rank: number | null } | null;
  previousStats?: { rating: number | null; gamesPlayed: number | null; rank: number | null } | null;
  members: RawMember;
};
export type RawTeam = {
  rating: number;
  wins: number;
  losses: number;
  ties?: number;
  id: number;
  legacyId: string;
  season: number;
  region: string;
  league?: { type: number | string } | null;
  leagueType?: number | string;
  queueType?: number | string;
  globalRank?: number | null;
  regionRank?: number | null;
  regionTeamCount?: number | null;
  lastPlayed?: string | null;
  members: RawMember[];
};
export type RawMatch = {
  match: { id: number; date: string; type: string; region: string; duration?: number | null };
  map: { id: number; name: string };
  participants: {
    participant: { playerCharacterId: number; decision: string; ratingChange?: number | null };
    team?: RawTeam | null;
    teamState?: { teamState?: { rating?: number | null } | null; race?: string | null } | null;
  }[];
};
export type RawSeason = { number: number; year: number; start: string; end: string; battlenetId: number; region: string };

// ---------- Shapes used by the pages ----------

export type Pro = { id: number; nickname: string; team: string | null; country: string | null };

export type PlayerRef = {
  id: number;
  /** Character name without the "#123" code. */
  name: string;
  region: string;
  race: Race | null;
  pro: Pro | null;
};

export type SearchHit = PlayerRef & {
  rating: number | null;
  ratingMax: number;
  league: League | null;
  games: number;
};

export type LadderRow = PlayerRef & {
  rank: number;
  rating: number;
  wins: number;
  losses: number;
  league: League | null;
  lastPlayed: string | null;
};

export type SeasonTeam = {
  season: number;
  region: string;
  race: Race | null;
  rating: number;
  league: League | null;
  wins: number;
  losses: number;
  regionRank: number | null;
  regionTeams: number | null;
};

export type MatchLine = {
  id: number;
  date: string;
  map: string;
  result: "win" | "loss" | "other";
  ratingChange: number | null;
  race: Race | null;
  opponent: PlayerRef | null;
  opponentRating: number | null;
};

// ---------- Helpers ----------

/** "SepeSusi#442" → "SepeSusi". */
export const characterName = (name: string) => name.replace(/#\d+$/, "");

const RACE_DIGIT: Record<string, Race> = { "1": "terran", "2": "protoss", "3": "zerg", "4": "random" };

/** A 1v1 team's legacy id ends with the race: "1.8318104.3" is a Zerg. */
export const raceFromLegacyId = (legacyId: string | null | undefined): Race | null => {
  const last = legacyId?.split(".").pop();
  return (last && RACE_DIGIT[last]) || null;
};

/** The race a member played most, from "raceGames" ({ ZERG: 979, TERRAN: 856 }). */
export function mainRace(raceGames: Record<string, number> | null | undefined): Race | null {
  const top = Object.entries(raceGames ?? {}).sort((a, b) => b[1] - a[1])[0];
  const r = top?.[0].toLowerCase();
  return isRace(r) ? r : null;
}

function proOf(m: RawMember): Pro | null {
  const id = m.proId ?? m.proPlayer?.proPlayer?.id;
  const nickname = m.proNickname ?? m.proPlayer?.proPlayer?.nickname;
  if (!id || !nickname) return null;
  return {
    id,
    nickname,
    team: m.proTeam ?? m.proPlayer?.proTeam?.name ?? m.proPlayer?.proTeam?.shortName ?? null,
    country: m.proPlayer?.proPlayer?.country ?? null,
  };
}

function refOf(m: RawMember, race: Race | null): PlayerRef {
  return { id: m.character.id, name: characterName(m.character.name), region: m.character.region, race, pro: proOf(m) };
}

const teamLeague = (t: RawTeam) => leagueOf(t.league?.type ?? t.leagueType);

// ---------- Transforms ----------

export function toSearchHits(raw: RawDistinctCharacter[]): SearchHit[] {
  return raw
    .filter((c) => c?.members?.character)
    .map((c) => ({
      ...refOf(c.members, mainRace(c.members.raceGames)),
      rating: c.currentStats?.rating ?? c.previousStats?.rating ?? null,
      ratingMax: c.ratingMax,
      league: leagueOf(c.leagueMax),
      games: c.totalGamesPlayed,
    }));
}

/** Search order: pros named like the query, then exact names, then the active and higher-rated players. */
export function rankSearchHits(hits: SearchHit[], q: string): SearchHit[] {
  const lower = q.trim().toLowerCase();
  const score = (h: SearchHit) =>
    (h.pro?.nickname.toLowerCase() === lower ? 4 : 0) + (h.name.toLowerCase() === lower ? 2 : 0) + (h.rating != null ? 1 : 0);
  return [...hits].sort((a, b) => score(b) - score(a) || (b.rating ?? b.ratingMax) - (a.rating ?? a.ratingMax));
}

export function toLadderRows(teams: RawTeam[]): LadderRow[] {
  return teams
    .filter((t) => t.members?.[0]?.character)
    .map((t, i) => ({
      ...refOf(t.members[0], raceFromLegacyId(t.legacyId) ?? mainRace(t.members[0].raceGames)),
      rank: t.regionRank ?? i + 1,
      rating: t.rating,
      wins: t.wins,
      losses: t.losses,
      league: teamLeague(t),
      lastPlayed: t.lastPlayed ?? null,
    }));
}

/** One line per season and race, newest season first, best rating first within a season. */
export function toSeasonTeams(teams: RawTeam[]): SeasonTeam[] {
  return teams
    .map((t) => ({
      season: t.season,
      region: t.region,
      race: raceFromLegacyId(t.legacyId) ?? mainRace(t.members?.[0]?.raceGames),
      rating: t.rating,
      league: teamLeague(t),
      wins: t.wins,
      losses: t.losses,
      regionRank: t.regionRank ?? null,
      regionTeams: t.regionTeamCount ?? null,
    }))
    .sort((a, b) => b.season - a.season || b.rating - a.rating);
}

const RESULT: Record<string, MatchLine["result"]> = { WIN: "win", LOSS: "loss" };

/** 1v1 games of a player, seen from that player's side. Team games and games without them are left out. */
export function toMatchLines(raw: RawMatch[], characterId: number): MatchLine[] {
  const out: MatchLine[] = [];
  for (const m of raw) {
    if (m.match.type !== "_1V1") continue;
    const me = m.participants.find((p) => p.participant.playerCharacterId === characterId);
    if (!me) continue;
    const them = m.participants.find((p) => p.participant.playerCharacterId !== characterId);
    const themMember = them?.team?.members?.find((x) => x.character.id === them.participant.playerCharacterId) ?? them?.team?.members?.[0];
    const raceOf = (p: typeof me | undefined) => {
      const r = p?.teamState?.race?.toLowerCase();
      return isRace(r) ? r : raceFromLegacyId(p?.team?.legacyId);
    };
    out.push({
      id: m.match.id,
      date: m.match.date,
      map: m.map?.name ?? "",
      result: RESULT[me.participant.decision] ?? "other",
      ratingChange: me.participant.ratingChange ?? null,
      race: raceOf(me),
      opponent: themMember ? refOf(themMember, raceOf(them)) : null,
      opponentRating: them?.teamState?.teamState?.rating ?? them?.team?.rating ?? null,
    });
  }
  return out;
}

/** Share of each race in a list of ladder rows (random left out), in percent. */
export function raceShare(rows: { race: Race | null }[]): { race: Race; count: number; pct: number }[] {
  const races: Race[] = ["terran", "protoss", "zerg"];
  const counted = rows.filter((r) => r.race && races.includes(r.race));
  return races.map((race) => {
    const count = counted.filter((r) => r.race === race).length;
    return { race, count, pct: counted.length ? (count / counted.length) * 100 : 0 };
  });
}

/** The season running now in a region (the latest one listed), as its Battle.net number. */
export function currentSeason(seasons: RawSeason[], region: Region, now = Date.now()): number | null {
  const mine = seasons.filter((s) => s.region === region).sort((a, b) => b.battlenetId - a.battlenetId);
  const running = mine.find((s) => Date.parse(s.start) <= now);
  return (running ?? mine[0])?.battlenetId ?? null;
}

/** Win rate in percent, null without games. */
export const winRate = (wins: number, losses: number) => (wins + losses > 0 ? (wins / (wins + losses)) * 100 : null);

/** Wins and losses against each opposing race over a player's recent 1v1 games (games without a known race are left out). */
export function matchupRecord(lines: MatchLine[]): { race: Race; wins: number; losses: number; rate: number | null }[] {
  const by = new Map<Race, { wins: number; losses: number }>();
  for (const l of lines) {
    const r = l.opponent?.race;
    if (!r || l.result === "other") continue;
    const x = by.get(r) ?? { wins: 0, losses: 0 };
    if (l.result === "win") x.wins++;
    else x.losses++;
    by.set(r, x);
  }
  return RACES.filter((r) => by.has(r)).map((race) => ({ race, ...by.get(race)!, rate: winRate(by.get(race)!.wins, by.get(race)!.losses) }));
}

export type MatchupCell = { wins: number; losses: number; rate: number | null };

/**
 * Race against race from many players' games: for each pair, how often the first race beat the second.
 * A game seen from both players' side counts once (by match id); mirror matchups and games without both races are left out.
 */
export function matchupTable(games: { id: number; race: Race | null; opponentRace: Race | null; result: MatchLine["result"] }[]): Record<string, MatchupCell> {
  const seen = new Set<number>();
  const cells: Record<string, MatchupCell> = {};
  const cell = (a: Race, b: Race) => (cells[`${a}-${b}`] ??= { wins: 0, losses: 0, rate: null });
  for (const g of games) {
    if (!g.race || !g.opponentRace || g.race === g.opponentRace || g.result === "other" || seen.has(g.id)) continue;
    seen.add(g.id);
    const [winner, loser] = g.result === "win" ? [g.race, g.opponentRace] : [g.opponentRace, g.race];
    cell(winner, loser).wins++;
    cell(loser, winner).losses++;
  }
  for (const c of Object.values(cells)) c.rate = winRate(c.wins, c.losses);
  return cells;
}
