import type { ScoutReport } from "@/games/aoe4/analysis/scout";
// "Partie en cours": who is in the game the player just launched, and what to know about them.
// Pure functions; the data comes from aoe4world (games/last, the player profile, the last games).

import { isListedMode } from "@/games/aoe4/aoe4world/labels";
import type { Game, LastGame, LastGamePlayer, ModeStats, Player } from "@/games/aoe4/aoe4world/types";

export type LiveStatus = "ongoing" | "finished" | "none";

export type LivePlayer = {
  profileId: number;
  name: string;
  country: string | null;
  civilization: string;
  randomCiv: boolean;
  /** Ladder of the game (rm_team, rm_solo, qm_2v2…): rating, rank, season record. */
  rating: number | null;
  /** Matchmaking rating in this game (aoe4world games/last), the hidden level the matchmaking uses. */
  mmr: number | null;
  maxRating: number | null;
  rankLevel: string | null;
  winRate: number | null;
  games: number;
  streak: number;
  /** Their record with the civilization they play now, on this ladder. */
  civGames: number | null;
  civWinRate: number | null;
  /** Their most played civilizations on this ladder. */
  topCivs: { civilization: string; pickRate: number; winRate: number }[];
  /** Last games, most recent first: true = win. */
  form: boolean[];
  /** Ranked solo and team ladders this season, solo first, then up to 2 past seasons of each. */
  ladders: LadderLine[];
  /** Openings seen in their last games and what to do against them (opponents only, filled as digests arrive). */
  scout?: ScoutReport | null;
};

export type LadderLine = { ladder: "rm_solo" | "rm_team"; season: number | null; current: boolean; rankLevel: string | null; rating: number | null };

/** Past seasons shown per ladder (Martin, 14/12: "6 en solo et 6 en équipe", aligned). */
export const PAST_SEASONS = 6;

/** Average MMR of a team, null when no player has one. */
export function teamMmr(players: LivePlayer[]): number | null {
  const xs = players.map((p) => p.mmr).filter((v): v is number => v !== null);
  return xs.length ? Math.round(xs.reduce((a, b) => a + b, 0) / xs.length) : null;
}

/** Solo then team, this season (with the season number) and the two before, from the profile. */
export function laddersOf(profile?: Player | null): LadderLine[] {
  const out: LadderLine[] = [];
  for (const ladder of ["rm_solo", "rm_team"] as const) {
    const m = profile?.modes?.[ladder];
    if (!m) continue;
    out.push({ ladder, season: m.season ?? null, current: true, rankLevel: m.rank_level ?? null, rating: m.rating ?? null });
    for (const s of (m.previous_seasons ?? []).slice().sort((a, b) => b.season - a.season).slice(0, PAST_SEASONS))
      out.push({ ladder, season: s.season, current: false, rankLevel: s.rank_level ?? null, rating: s.rating ?? null });
  }
  return out;
}

export type LiveView = {
  status: LiveStatus;
  game: {
    id: number;
    map: string;
    kind: string;
    leaderboard: string;
    startedAt: string;
    duration: number | null;
    server: string | null;
  } | null;
  /** Account of the viewer seen in this game. */
  viewer: number | null;
  allies: LivePlayer[];
  /** One list per opposing team. */
  opponents: LivePlayer[][];
};

const startOf = (g: LastGame) => Date.parse(g.started_at) || 0;

/**
 * The game to show among the last games of the viewer's accounts: one in progress first,
 * else the most recent. Custom games stay private (as in the aoe4world overlay).
 */
export function pickGame(games: (LastGame | null)[]): LastGame | null {
  const listed = games.filter((g): g is LastGame => !!g && isListedMode(g.kind) && Array.isArray(g.teams));
  const ongoing = listed.filter((g) => g.ongoing).sort((a, b) => startOf(b) - startOf(a));
  if (ongoing[0]) return ongoing[0];
  return listed.sort((a, b) => startOf(b) - startOf(a))[0] ?? null;
}

export function statusOf(game: LastGame | null): LiveStatus {
  if (!game) return "none";
  return game.ongoing ? "ongoing" : "finished";
}

/** The viewer's team and the opposing teams. With no account of the viewer in the game, the first team is "ours". */
export function splitTeams(game: LastGame, viewerIds: number[]): { viewer: number | null; mine: LastGamePlayer[]; others: LastGamePlayer[][] } {
  const ids = new Set(viewerIds);
  const index = game.teams.findIndex((t) => t.some((p) => ids.has(p.profile_id)));
  const mineIndex = index >= 0 ? index : 0;
  const viewer = game.teams[mineIndex]?.find((p) => ids.has(p.profile_id))?.profile_id ?? null;
  return {
    viewer,
    mine: game.teams[mineIndex] ?? [],
    others: game.teams.filter((_, i) => i !== mineIndex),
  };
}

/** Win (true) or loss (false) of a player in each game, most recent first; unknown results are skipped. */
export function formOf(profileId: number, games: Game[]): boolean[] {
  const out: boolean[] = [];
  for (const g of games) {
    const me = g.teams.flat().find((t) => t.player.profile_id === profileId)?.player;
    if (me?.result === "win") out.push(true);
    else if (me?.result === "loss") out.push(false);
  }
  return out;
}

const round = (n: number | null | undefined) => (typeof n === "number" ? Math.round(n) : null);

/**
 * What to know about a player of the game. `profile` and `recent` are optional:
 * the game itself already carries the ladder stats, the profile adds civilizations.
 */
export function livePlayer(p: LastGamePlayer, leaderboard: string, profile?: Player | null, recent?: Game[] | null): LivePlayer {
  const fromGame: ModeStats | null | undefined = p.modes?.[leaderboard];
  const fromProfile: ModeStats | undefined = profile?.modes?.[leaderboard];
  const m = fromGame ?? fromProfile;
  const civs = fromProfile?.civilizations ?? [];
  const current = civs.find((c) => c.civilization === p.civilization);
  return {
    profileId: p.profile_id,
    name: p.name,
    country: p.country ?? profile?.country ?? null,
    civilization: p.civilization,
    randomCiv: !!p.civilization_randomized,
    rating: m?.rating ?? p.rating ?? null,
    mmr: round(p.mmr),
    maxRating: m?.max_rating ?? null,
    rankLevel: m?.rank_level ?? null,
    winRate: round(m?.win_rate),
    games: m?.games_count ?? 0,
    streak: m?.streak ?? 0,
    civGames: current ? current.games_count : profile ? 0 : null,
    civWinRate: current ? Math.round(current.win_rate) : null,
    topCivs: [...civs]
      .sort((a, b) => b.games_count - a.games_count)
      .slice(0, 3)
      .map((c) => ({ civilization: c.civilization, pickRate: Math.round(c.pick_rate), winRate: Math.round(c.win_rate) })),
    form: recent ? formOf(p.profile_id, recent).slice(0, 10) : [],
    ladders: laddersOf(profile),
  };
}

/**
 * Link to the composition tool, filled with both teams (1v1 to 4v4).
 * Quick matches use the ranked numbers of the same size.
 */
export function teamPlanHref(view: Pick<LiveView, "game" | "allies" | "opponents">): string | null {
  const size = Number(/^(?:rm|qm)_([1234])v\1$/.exec(view.game?.kind ?? "")?.[1]);
  const theirs = view.opponents[0] ?? [];
  if (!size || view.opponents.length !== 1 || view.allies.length !== size || theirs.length !== size) return null;
  const q = new URLSearchParams({ mode: `rm_${size}v${size}` });
  view.allies.forEach((p, i) => q.set(`n${i + 1}`, p.civilization));
  theirs.forEach((p, i) => q.set(`e${i + 1}`, p.civilization));
  if (view.game?.map) q.set("carte", view.game.map);
  return `/aoe4/outils/compositions?${q}`;
}

/** Where the "Me" tab opens: the live game while one of the player's accounts plays, else the profile. */
export function meHref(games: (LastGame | null)[]): "/aoe4/partie-en-cours" | "/aoe4/progression" {
  return statusOf(pickGame(games)) === "ongoing" ? "/aoe4/partie-en-cours" : "/aoe4/progression";
}

/** Game clock (seconds) at which the plan moves on to its 1st, 2nd and 3rd age. */
export const AGE_STARTS = [0, 600, 1080];

/** Age shown by default for a game clock: Feudal from the start (the plan's first age), Castle then Imperial. */
export function ageAt(seconds: number, ages: number): number {
  const i = seconds < 600 ? 0 : seconds < 1080 ? 1 : 2;
  return Math.min(i, Math.max(0, ages - 1));
}
