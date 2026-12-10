import { getAccountByPuuid, getChallengers, getMatch, getMatchIds } from "../riot/client";
import type { RawMatch, RawParticipant } from "../riot/match";
import type { Platform } from "../riot/regions";

export type LadderPlayer = {
  rank: number;
  puuid: string;
  gameName: string;
  tagLine: string;
  lp: number;
  wins: number;
  losses: number;
  /** Last solo/duo game of the player, to open its analysis. */
  last: { m: RawMatch; me: RawParticipant } | null;
};

/** Top of a server's ladder with each player's latest ranked game: the games worth studying. Null when Riot refuses. */
export async function ladderGames(platform: Platform, count = 8): Promise<LadderPlayer[] | { error: string }> {
  try {
    const top = (await getChallengers(platform)).slice(0, count);
    return await Promise.all(
      top.map(async (e, i): Promise<LadderPlayer | null> => {
        const [acc, ids] = await Promise.all([getAccountByPuuid(platform, e.puuid), getMatchIds(platform, e.puuid, 1, 420)]);
        if (!acc) return null;
        const m = ids[0] ? await getMatch(platform, ids[0]) : null;
        const me = m?.info.participants.find((p) => p.puuid === e.puuid);
        return { rank: i + 1, puuid: e.puuid, gameName: acc.gameName, tagLine: acc.tagLine, lp: e.leaguePoints, wins: e.wins, losses: e.losses, last: m && me ? { m, me } : null };
      }),
    ).then((xs) => xs.filter((x): x is LadderPlayer => x !== null));
  } catch (e) {
    console.error(e);
    return { error: e instanceof Error && e.message ? e.message : "Riot ne répond pas, réessaie dans une minute." };
  }
}
