import { cacheLife } from "next/cache";
import { getPlayerGames } from "@/games/aoe4/aoe4world/client";
import { AOE4WORLD_HEADERS } from "@/games/aoe4/aoe4world/user-agent";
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
  /** aoe4world profile ids of the other team (0 when unknown), in the same order. */
  opponentIds: number[];
  rating: number | null;
  /** League of the creator at that game ("gold"), when the game is ranked. */
  league: string | null;
  /** League and division ("conqueror_2"), for the medal. */
  level: string | null;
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

/** League and division ("gold_2") of a rating, from the same thresholds as the ladder. */
export const levelOf = (rating: number | null | undefined): string | null => {
  if (rating == null) return null;
  const tier = [...RANK_TIERS].reverse().find((t) => rating >= t.min);
  return tier ? tier.level : null;
};

/** Length of a YouTube video in seconds (read once from its page, kept for days); null when unknown. */
async function youtubeLength(id: string): Promise<number | null> {
  "use cache";
  cacheLife("days");
  try {
    const res = await fetch(`https://www.youtube.com/watch?v=${id}`, { headers: { "Accept-Language": "en" }, signal: AbortSignal.timeout(6000) });
    if (!res.ok) return null;
    const m = (await res.text()).match(/"lengthSeconds":"(\d+)"/);
    return m ? Number(m[1]) : null;
  } catch {
    return null;
  }
}

/** Pros of aoe4world's e-sport ranking who have a Twitch channel: the most recently active ones (at most 8), one request. */
async function activePros(skip: number[]): Promise<Creator[]> {
  try {
    const res = await fetch("https://aoe4world.com/api/v0/esports/leaderboards/1?limit=50", { headers: AOE4WORLD_HEADERS, signal: AbortSignal.timeout(8000) });
    if (!res.ok) return [];
    const { players } = (await res.json()) as { players: { name: string; profile_id: number; country?: string; social?: { twitch?: string } | null; is_active?: boolean; last_game_at?: string | null }[] };
    return players
      .filter((p) => p.profile_id && p.is_active && p.social?.twitch && !skip.includes(p.profile_id))
      .sort((a, b) => (b.last_game_at ?? "").localeCompare(a.last_game_at ?? ""))
      .slice(0, 8)
      .map((p): Creator => ({ name: p.name, profileId: p.profile_id, twitch: p.social!.twitch!.split("/").filter(Boolean).pop(), lang: p.country === "fr" ? "fr" : "en" }));
  } catch {
    return [];
  }
}

/** The recent games of every followed creator, with a replay link at the right second where one exists. */
export async function watchGames(): Promise<WatchGame[]> {
  // Shared between instances (remote cache) and kept for a day: a visit after a quiet hour used to wait for ~45
  // creators' histories, videos and replays to be read again (Martin, 10/12: "Regarder" is slow). Now the
  // last list is shown at once and refreshed in the background every 10 minutes.
  "use cache: remote";
  cacheLife({ stale: 300, revalidate: 600, expire: 86400 });
  const youtube = await aoe4Videos().catch(() => []);
  const creators = [...CREATORS, ...(await activePros(CREATORS.map((c) => c.profileId)))];
  const rows = await Promise.all(
    creators.map(async (c): Promise<WatchGame[]> => {
      try {
        const [{ games }, vods] = await Promise.all([getPlayerGames(c.profileId, { limit: 20 }), c.twitch ? twitchVods(c.twitch) : Promise.resolve([])]);
        const ytVideos = c.youtubeChannelId ? youtube.filter((v) => v.channelId === c.youtubeChannelId) : [];
        const built = await Promise.all(
          games
          .filter((g) => g.duration > 0)
          .map(async (g): Promise<WatchGame | null> => {
            const me = g.teams.flat().find((x) => x.player.profile_id === c.profileId)?.player;
            if (!me) return null;
            const myTeam = g.teams.find((t) => t.some((x) => x.player.profile_id === c.profileId));
            const vod = vods.find((v) => Date.parse(v.published) <= Date.parse(g.started_at) && Date.parse(g.started_at) < Date.parse(v.published) + v.seconds * 1000);
            let yt = vod ? null : videoAt(ytVideos, g.started_at);
            // The game must fall inside the video: a stream that ended hours earlier is not the replay.
            if (yt) {
              const len = await youtubeLength(yt.id);
              if (len !== null && Date.parse(g.started_at) > Date.parse(yt.published!) + (len + 600) * 1000) yt = null;
            }
            const replay = vod
              ? { platform: "twitch" as const, url: twitchReplayUrl(vod.id, offsetSeconds(g.started_at, vod.published)) }
              : yt
                ? { platform: "youtube" as const, url: youtubeReplayUrl(yt.id, offsetSeconds(g.started_at, yt.published!)) }
                : null;
            const rating = me.rating ?? null;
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
              opponentIds: g.teams.filter((t) => t !== myTeam).flat().map((x) => x.player.profile_id ?? 0),
              rating,
              league: g.leaderboard?.startsWith("rm_") ? leagueOf(rating) : null,
              level: g.leaderboard?.startsWith("rm_") ? levelOf(rating) : null,
              result: me.result === "win" ? "win" : me.result === "loss" ? "loss" : null,
              replay,
              channels: { twitch: c.twitch, youtube: c.youtube },
            };
          }),
        );
        return built.filter((x): x is WatchGame => x !== null);
      } catch (e) {
        console.error(e);
        return [];
      }
    }),
  );
  return rows.flat().sort((a, b) => b.startedAt.localeCompare(a.startedAt));
}
