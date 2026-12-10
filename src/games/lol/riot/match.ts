// Turns a match-v5 game into what a match line shows, for one player.

export const QUEUES: Record<number, string> = {
  420: "Solo/duo",
  440: "Flexible",
  400: "Normale draft",
  430: "Normale aveugle",
  490: "Partie rapide",
  450: "ARAM",
  700: "Clash",
  1700: "Arena",
  1900: "URF",
  900: "ARURF",
};

export const POSITIONS: Record<string, string> = {
  TOP: "Haut",
  JUNGLE: "Jungle",
  MIDDLE: "Milieu",
  BOTTOM: "Bas",
  UTILITY: "Support",
};

export type RawParticipant = {
  puuid: string;
  riotIdGameName?: string;
  riotIdTagline?: string;
  championId: number;
  championName: string;
  champLevel: number;
  teamId: number;
  teamPosition?: string;
  win: boolean;
  kills: number;
  deaths: number;
  assists: number;
  totalMinionsKilled: number;
  neutralMinionsKilled: number;
  goldEarned: number;
  totalDamageDealtToChampions: number;
  visionScore: number;
  item0: number;
  item1: number;
  item2: number;
  item3: number;
  item4: number;
  item5: number;
  item6: number;
  summoner1Id: number;
  summoner2Id: number;
  totalDamageTaken?: number;
  damageSelfMitigated?: number;
  totalHealsOnTeammates?: number;
  timeCCingOthers?: number;
  damageDealtToObjectives?: number;
  damageDealtToTurrets?: number;
  turretTakedowns?: number;
  dragonKills?: number;
  baronKills?: number;
  wardsPlaced?: number;
  wardsKilled?: number;
  visionWardsBoughtInGame?: number;
  firstBloodKill?: boolean;
  largestMultiKill?: number;
  pentaKills?: number;
  quadraKills?: number;
  doubleKills?: number;
  tripleKills?: number;
  totalTimeSpentDead?: number;
  /** Arena: final place of the duo (1 to 8). */
  placement?: number;
  subteamPlacement?: number;
  playerSubteamId?: number;
  perks?: { styles?: { style: number; selections?: { perk: number }[] }[] };
};

export type RawMatch = {
  metadata: { matchId: string };
  info: {
    gameCreation: number;
    gameDuration: number;
    gameEndTimestamp?: number;
    queueId: number;
    gameVersion: string;
    participants: RawParticipant[];
    teams?: RawTeam[];
  };
};

export type RawTeam = {
  teamId: number;
  win: boolean;
  bans?: { championId: number; pickTurn: number }[];
  objectives?: Record<string, { first?: boolean; kills: number }>;
};

type Mate = { championId: number; champion: string; name: string };

export type MatchLine = {
  id: string;
  queue: string;
  queueId: number;
  date: number;
  minutes: number;
  /** Remake: games shorter than 4 minutes do not count. */
  remake: boolean;
  win: boolean;
  champion: string;
  /** Riot's numeric key, to find the champion in Data Dragon. */
  championId: number;
  level: number;
  position?: string;
  kills: number;
  deaths: number;
  assists: number;
  /** (kills + assists) / deaths, or kills + assists with no death. */
  kda: number;
  cs: number;
  csPerMin: number;
  gold: number;
  damage: number;
  /** Share of the team's kills the player took part in, 0–1. */
  killShare: number;
  vision: number;
  items: number[];
  trinket: number;
  keystone?: number;
  team: Mate[];
  enemies: Mate[];
};

export function toMatchLine(m: RawMatch, puuid: string): MatchLine | null {
  const me = m.info.participants.find((p) => p.puuid === puuid);
  if (!me) return null;
  const seconds = m.info.gameDuration;
  const minutes = seconds / 60;
  const mates = m.info.participants.filter((p) => p.teamId === me.teamId);
  const teamKills = mates.reduce((s, p) => s + p.kills, 0);
  const cs = me.totalMinionsKilled + me.neutralMinionsKilled;
  const who = (p: RawParticipant) => ({ championId: p.championId, champion: p.championName, name: p.riotIdGameName ?? "" });
  return {
    id: m.metadata.matchId,
    queue: QUEUES[m.info.queueId] ?? "Autre mode",
    queueId: m.info.queueId,
    date: m.info.gameEndTimestamp ?? m.info.gameCreation,
    minutes,
    remake: seconds < 240,
    win: me.win,
    champion: me.championName,
    championId: me.championId,
    level: me.champLevel,
    position: me.teamPosition ? POSITIONS[me.teamPosition] : undefined,
    kills: me.kills,
    deaths: me.deaths,
    assists: me.assists,
    kda: me.deaths ? (me.kills + me.assists) / me.deaths : me.kills + me.assists,
    cs,
    csPerMin: minutes ? cs / minutes : 0,
    gold: me.goldEarned,
    damage: me.totalDamageDealtToChampions,
    killShare: teamKills ? (me.kills + me.assists) / teamKills : 0,
    vision: me.visionScore,
    items: [me.item0, me.item1, me.item2, me.item3, me.item4, me.item5],
    trinket: me.item6,
    keystone: me.perks?.styles?.[0]?.selections?.[0]?.perk,
    team: mates.map(who),
    enemies: m.info.participants.filter((p) => p.teamId !== me.teamId).map(who),
  };
}

/** Wins, games and averages over the games that count (no remakes). */
export function summarize(lines: MatchLine[]) {
  const played = lines.filter((l) => !l.remake);
  const n = played.length || 1;
  const sum = (f: (l: MatchLine) => number) => played.reduce((s, l) => s + f(l), 0);
  const byChampion = new Map<string, { games: number; wins: number }>();
  for (const l of played) {
    const c = byChampion.get(l.champion) ?? { games: 0, wins: 0 };
    c.games++;
    if (l.win) c.wins++;
    byChampion.set(l.champion, c);
  }
  return {
    games: played.length,
    wins: played.filter((l) => l.win).length,
    kills: sum((l) => l.kills) / n,
    deaths: sum((l) => l.deaths) / n,
    assists: sum((l) => l.assists) / n,
    csPerMin: sum((l) => l.csPerMin) / n,
    champions: [...byChampion.entries()]
      .map(([champion, c]) => ({ champion, ...c }))
      .sort((a, b) => b.games - a.games || b.wins - a.wins),
  };
}
