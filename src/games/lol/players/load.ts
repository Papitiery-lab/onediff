import { getChampions, getRunes, getVersion } from "../data/ddragon";
import { getAccount, getMatch, getMatchIds, getRanks, getSummoner, RiotError, type RankEntry } from "../riot/client";
import type { RawMatch } from "../riot/match";
import { modeQueue, type ModeId, type Platform } from "../riot/regions";

/** Everything a LoL profile needs from Riot, or the message to show when Riot refuses. */
export async function loadProfile(platform: Platform, gameName: string, tagLine: string, mode: ModeId, count: number, start = 0) {
  try {
    const account = await getAccount(platform, gameName, tagLine);
    if (!account) return { account: null } as const;
    const [summoner, ranks, ids, version, champions, runes] = await Promise.all([
      getSummoner(platform, account.puuid),
      getRanks(platform, account.puuid),
      getMatchIds(platform, account.puuid, count, modeQueue(mode), start),
      getVersion(),
      getChampions(),
      getRunes(),
    ]);
    const matches = (await Promise.all(ids.map((m) => getMatch(platform, m)))).filter((m): m is RawMatch => !!m);
    return { account, summoner, ranks, matches, ids, version, champions, runes } as const;
  } catch (e) {
    if (e instanceof RiotError) return { error: e.message } as const;
    throw e;
  }
}

export type { RankEntry };
