import { cacheLife } from "next/cache";
import { getPlayerGames } from "@/games/aoe4/aoe4world/client";
import { RANK_TIERS } from "@/games/aoe4/aoe4world/stats";
import { aoe4Videos } from "@/games/aoe4/youtube/client";
import { CREATORS, type Creator } from "./creators";
import { offsetSeconds, twitchReplayUrl, videoAt, youtubeReplayUrl } from "./replay";
import { twitchVods } from "./twitch";

export type WatchGame = {
  creator: string;
  lang: Creator["lang"];
  gameId: number;
  profileId: number;
  startedAt: string;
  map: string;
  kind: string;
  civ: string;
  /** Civilizations of the other team. */
  against: string[];
  /** Names of the other team's players. */
  opponents: string[];
  rating: number | null;
  /** League of the creator at that game ("gold"), when the game is ranked. */
  league: string | null;
  result: "win" | "loss" | null;
  /** Replay at the right moment, when one is found. */
  replay: { platform: "twitch" | "youtube"; url: string } | null;
  channels: { twitch?: string; youtube?: string };
};

export const leagueOf = (rating: number | null | undefined): string | null => {
  if (rating == null) return null;
  const tier = [...RANK_TIERS].reverse().find((t) => rating >= t.min);
  return tier ? tier.level.split("_")[0] : null;
};

/** The recent games of every followed creator, with a replay link at the right second where one exists. */
export async function watchGames(): Promise<WatchGame[]> {
  "use cache: remote";
  cacheLife("minutes");
  const youtube = await aoe4Videos().catch(() => []);
  const rows = await Promise.all(
    CREATORS.map(async (c): Promise<WatchGame[]> => {
      try {
        const [{ games }, vods] = await Promise.all([getPlayerGames(c.profileId, { limit: 20 }), c.twitch ? twitchVods(c.twitch) : Promise.resolve([])]);
        const ytVideos = c.youtubeChannelId ? youtube.filter((v) => v.channelId === c.youtubeChannelId) : [];
        return games
          .filter((g) => g.duration > 0)
          .map((g): WatchGame | null => {
            const me = g.teams.flat().find((x) => x.player.profile_id === c.profileId)?.player;
            if (!me) return null;
            const myTeam = g.teams.find((t) => t.some((x) => x.player.profile_id === c.profileId));
            const vod = vods.find((v) => Date.parse(v.published) <= Date.parse(g.started_at) && Date.parse(g.started_at) < Date.parse(v.published) + v.seconds * 1000);
            const yt = videoAt(ytVideos, g.started_at);
            const replay = vod
              ? { platform: "twitch" as const, url: twitchReplayUrl(vod.id, offsetSeconds(g.started_at, vod.published)) }
              : yt
                ? { platform: "youtube" as const, url: youtubeReplayUrl(yt.id, offsetSeconds(g.started_at, yt.published!)) }
                : null;
            const rating = me.rating ?? me.mmr ?? null;
            return {
              creator: c.name,
              lang: c.lang,
              gameId: g.game_id,
              profileId: c.profileId,
              startedAt: g.started_at,
              map: g.map,
              kind: g.kind,
              civ: me.civilization,
              against: g.teams.filter((t) => t !== myTeam).flat().map((x) => x.player.civilization),
              opponents: g.teams.filter((t) => t !== myTeam).flat().map((x) => x.player.name),
              rating,
              league: g.leaderboard?.startsWith("rm_") ? leagueOf(rating) : null,
              result: me.result === "win" ? "win" : me.result === "loss" ? "loss" : null,
              replay,
              channels: { twitch: c.twitch, youtube: c.youtube },
            };
          })
          .filter((x): x is WatchGame => x !== null);
      } catch (e) {
        console.error(e);
        return [];
      }
    }),
  );
  return rows.flat().sort((a, b) => b.startedAt.localeCompare(a.startedAt));
}
