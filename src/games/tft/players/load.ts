import { getAccount, getSummoner, RiotError } from "@/games/lol/riot/client";
import type { Platform } from "@/games/lol/riot/regions";
import { getTftMatch, getTftMatchIds, getTftRanks, type TftMatch } from "../riot/client";

/** Everything a TFT profile needs from Riot, or the message to show when Riot refuses. */
export async function loadTftProfile(platform: Platform, gameName: string, tagLine: string, count: number, start = 0) {
  try {
    const account = await getAccount(platform, gameName, tagLine);
    if (!account) return { account: null } as const;
    const [summoner, ranks, ids] = await Promise.all([getSummoner(platform, account.puuid), getTftRanks(platform, account.puuid), getTftMatchIds(platform, account.puuid, count, start)]);
    const matches = (await Promise.all(ids.map((m) => getTftMatch(platform, m)))).filter((m): m is TftMatch => !!m);
    return { account, summoner, ranks, matches, ids } as const;
  } catch (e) {
    if (e instanceof RiotError) return { error: e.message } as const;
    throw e;
  }
}
