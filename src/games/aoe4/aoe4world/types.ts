// Types for the aoe4world API (https://aoe4world.com/api).
// Only the fields Replay Lab uses are typed.

export type ModeStats = {
  rating?: number;
  max_rating?: number;
  rank?: number;
  rank_level?: string | null;
  streak?: number;
  games_count: number;
  wins_count: number;
  losses_count: number;
  win_rate?: number;
  last_game_at?: string;
  /** Season number, on the seasonal ladders (rm_solo, rm_team). */
  season?: number;
  previous_seasons?: SeasonStats[];
  civilizations?: { civilization: string; win_rate: number; pick_rate: number; games_count: number }[];
};

export type SeasonStats = {
  season: number;
  rating?: number;
  rank?: number;
  rank_level?: string | null;
  games_count: number;
  wins_count: number;
  losses_count: number;
  win_rate?: number;
  last_game_at?: string;
};

export type Player = {
  name: string;
  profile_id: number;
  country?: string;
  site_url: string;
  avatars?: { small?: string; medium?: string; full?: string };
  modes: Record<string, ModeStats>;
};

export type PlayerSearchResult = {
  players: { name: string; profile_id: number; country?: string; last_game_at?: string }[];
};

export type GamePlayer = {
  profile_id: number;
  name: string;
  result: "win" | "loss" | null;
  civilization: string;
  country?: string;
  mmr?: number | null;
  mmr_diff?: number | null;
  rating?: number | null;
  rating_diff?: number | null;
};

export type Game = {
  game_id: number;
  started_at: string;
  /** Null while the game is being played. */
  duration: number;
  /** True in a games list for a game still being played: no result, no duration and no summary yet. */
  ongoing?: boolean;
  map: string;
  kind: string;
  leaderboard: string;
  patch: number;
  season?: number;
  average_mmr?: number | null;
  teams: { player: GamePlayer }[][];
};

export type GamesPage = { games: Game[]; total_count?: number; page?: number; per_page?: number; offset?: number };

export type LeaderboardPlayer = {
  name: string;
  profile_id: number;
  country?: string | null;
  rating: number;
  max_rating?: number;
  rank: number;
  rank_level?: string | null;
  streak?: number;
  games_count: number;
  wins_count: number;
  losses_count: number;
  win_rate: number;
  last_game_at?: string;
  twitch_is_live?: boolean;
  twitch_url?: string | null;
};

export type LeaderboardPage = {
  key: string;
  name: string;
  season?: number;
  total_count: number;
  page: number;
  per_page: number;
  count: number;
  next_page?: number | null;
  players: LeaderboardPlayer[];
};

export type CivStat = {
  civilization: string;
  win_rate: number;
  pick_rate?: number;
  games_count: number;
  duration_median?: number;
};

export type CivStats = { leaderboard: string; rating: string | null; rank_level: string | null; patch: string; data: CivStat[] };

export type MapStat = { map_id: number; map: string; games_count: number; duration_median?: number; highest_win_rate_civilization?: string };
export type MapStats = { leaderboard: string; patch: string; data: MapStat[] };
export type MapCivStats = CivStats & { map_id: number; map: string };

// Game summary (undocumented route of aoe4world.com, see client.ts).
export type BuildOrderItem = {
  id: string;
  icon: string;
  /** Game id, the same as data.aoe4world variations[].pbgid. */
  pbgid?: number;
  type: string;
  finished: number[];
  constructed: number[];
  destroyed: number[];
};

export type SummaryPlayer = {
  /** In-game player colour, from 0 (see analysis/player-colors.ts). */
  playerColor?: number;
  profileId: number | string;
  name: string;
  civilization: string;
  team: number | string;
  apm: number;
  result: "win" | "loss";
  _stats: {
    ekills?: number;
    edeaths?: number;
    sqkill?: number;
    sqlost?: number;
    sqprod?: number;
    unitprod?: number;
    bprod?: number;
    upg?: number;
    gt?: number;
    inactperiod?: number;
    totalcmds?: number;
    /** Buildings lost. */
    blost?: number;
    /** Sacred sites captured, lost and recaptured. */
    pcap?: number;
    plost?: number;
    precap?: number;
  };
  actions: Record<string, number[]>;
  scores: { total: number; military: number; economy: number; technology: number; society: number };
  totalResourcesGathered: Record<string, number>;
  totalResourcesSpent: Record<string, number>;
  resources: {
    timestamps: number[];
    food: number[];
    gold: number[];
    stone: number[];
    wood: number[];
    oliveoil?: number[];
    /** Gathering rates per minute, same samples. */
    goldPerMin?: number[];
    woodPerMin?: number[];
  };
  buildOrder: BuildOrderItem[];
  analysis?: { landmarks?: { gameTime: number; newAge: number | null; name: string }[] };
};

export type GameSummary = {
  gameId: number;
  winReason: string;
  mapName: string;
  leaderboard: string;
  duration: number;
  players: SummaryPlayer[];
};

// GET /api/v0/players/{id}/games/last: the player's current game when one is ongoing, else the last one.
// Unlike /games, players are listed directly in each team and carry their stats per mode.
export type LastGamePlayer = {
  profile_id: number;
  name: string;
  civilization: string;
  civilization_randomized?: boolean;
  result?: "win" | "loss" | null;
  rating?: number | null;
  mmr?: number | null;
  country?: string | null;
  avatars?: { small?: string; medium?: string; full?: string };
  modes?: Record<string, ModeStats | null>;
};

export type LastGame = {
  filters?: { profile_ids?: number[] };
  game_id: number;
  started_at: string;
  duration?: number | null;
  map: string;
  kind: string;
  leaderboard: string;
  server?: string;
  ongoing: boolean;
  just_finished: boolean;
  teams: LastGamePlayer[][];
};
