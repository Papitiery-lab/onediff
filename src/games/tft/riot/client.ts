import { cacheLife } from "next/cache";
import { riot } from "@/games/lol/riot/client";
import { PLATFORMS, type Platform } from "@/games/lol/riot/regions";

// TFT through the Riot API: tft-league-v1 (ranks) and tft-match-v1 (games). Same key and rate limits as LoL.

export type TftRank = { queueType: string; tier: string; rank: string; leaguePoints: number; wins: number; losses: number };

export type TftUnit = { character_id: string; tier: number; rarity?: number; itemNames?: string[] };
export type TftTraitHit = { name: string; num_units: number; style: number; tier_current: number; tier_total: number };
export type TftParticipant = {
  puuid: string;
  riotIdGameName?: string;
  riotIdTagline?: string;
  placement: number;
  level: number;
  gold_left: number;
  last_round: number;
  players_eliminated: number;
  total_damage_to_players: number;
  time_eliminated: number;
  augments?: string[];
  traits: TftTraitHit[];
  units: TftUnit[];
  win?: boolean;
};
export type TftMatch = {
  metadata: { match_id: string };
  info: { game_datetime: number; game_length: number; queue_id: number; tft_set_number?: number; game_version?: string; participants: TftParticipant[] };
};

export async function getTftRanks(platform: Platform, puuid: string): Promise<TftRank[]> {
  "use cache";
  cacheLife("minutes");
  return (await riot<TftRank[]>(platform, `/tft/league/v1/by-puuid/${puuid}`)) ?? [];
}

export async function getTftMatchIds(platform: Platform, puuid: string, count = 10, start = 0): Promise<string[]> {
  "use cache";
  cacheLife("minutes");
  return (await riot<string[]>(PLATFORMS[platform].region, `/tft/match/v1/matches/by-puuid/${puuid}/ids?start=${start}&count=${count}`)) ?? [];
}

/** A finished game never changes: kept as long as the cache allows. */
export async function getTftMatch(platform: Platform, id: string): Promise<TftMatch | null> {
  "use cache";
  cacheLife("max");
  const m = await riot<TftMatch>(PLATFORMS[platform].region, `/tft/match/v1/matches/${encodeURIComponent(id)}`);
  if (!m) return null;
  return {
    metadata: { match_id: m.metadata.match_id },
    info: {
      game_datetime: m.info.game_datetime,
      game_length: m.info.game_length,
      queue_id: m.info.queue_id,
      tft_set_number: m.info.tft_set_number,
      game_version: m.info.game_version,
      participants: m.info.participants.map((p) => ({
        puuid: p.puuid,
        riotIdGameName: p.riotIdGameName,
        riotIdTagline: p.riotIdTagline,
        placement: p.placement,
        level: p.level,
        gold_left: p.gold_left,
        last_round: p.last_round,
        players_eliminated: p.players_eliminated,
        total_damage_to_players: p.total_damage_to_players,
        time_eliminated: p.time_eliminated,
        augments: p.augments,
        traits: p.traits.filter((t) => t.tier_current > 0).map((t) => ({ name: t.name, num_units: t.num_units, style: t.style, tier_current: t.tier_current, tier_total: t.tier_total })),
        units: p.units.map((u) => ({ character_id: u.character_id, tier: u.tier, rarity: u.rarity, itemNames: u.itemNames })),
      })),
    },
  };
}
