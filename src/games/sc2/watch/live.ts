import { cacheLife } from "next/cache";
import { twitchApi } from "@/games/aoe4/watch/twitch";

export type Sc2Stream = { login: string; name: string; title: string; viewers: number; lang: string; tags: string[]; thumbnail: string; startedAt: string };

type Helix<T> = { data?: T[] };

/** StarCraft II streams live on Twitch right now, most watched first (French and English channels). Empty without a Twitch key. */
export async function sc2LiveStreams(): Promise<Sc2Stream[] | null> {
  "use cache: remote";
  cacheLife({ stale: 60, revalidate: 120, expire: 600 });
  const game = await twitchApi<Helix<{ id: string }>>("/helix/games?name=StarCraft%20II");
  const id = game?.data?.[0]?.id;
  if (!id) return null;
  const langs = ["en", "fr"];
  const lists = await Promise.all(
    langs.map((l) =>
      twitchApi<Helix<{ user_login: string; user_name: string; title: string; viewer_count: number; language: string; tags?: string[]; thumbnail_url: string; started_at: string }>>(
        `/helix/streams?game_id=${id}&first=20&language=${l}`,
      ),
    ),
  );
  if (lists.every((l) => l === null)) return null;
  return lists
    .flatMap((l) => l?.data ?? [])
    .map((s) => ({
      login: s.user_login,
      name: s.user_name,
      title: s.title,
      viewers: s.viewer_count,
      lang: s.language,
      tags: s.tags ?? [],
      thumbnail: s.thumbnail_url.replace("{width}", "440").replace("{height}", "248"),
      startedAt: s.started_at,
    }))
    .sort((a, b) => b.viewers - a.viewers)
    .slice(0, 24);
}
