import { cacheLife } from "next/cache";
import { twitchApi } from "@/games/aoe4/watch/twitch";

export type TftStream = { login: string; name: string; title: string; viewers: number; lang: string; thumbnail: string };

type Helix<T> = { data?: T[] };
type Raw = { user_login: string; user_name: string; title: string; viewer_count: number; language: string; thumbnail_url: string };

/** Teamfight Tactics streams live on Twitch right now, most watched first (French and English). Null without a Twitch key or when Twitch fails. */
export async function tftLiveStreams(): Promise<TftStream[] | null> {
  "use cache: remote";
  cacheLife({ stale: 60, revalidate: 120, expire: 600 });
  const game = await twitchApi<Helix<{ id: string }>>("/helix/games?name=Teamfight%20Tactics");
  const id = game?.data?.[0]?.id;
  if (!id) return null;
  const lists = await Promise.all(["fr", "en"].map((l) => twitchApi<Helix<Raw>>(`/helix/streams?game_id=${id}&first=24&language=${l}`)));
  if (lists.every((l) => l === null)) return null;
  return lists
    .flatMap((l) => l?.data ?? [])
    .map((s) => ({
      login: s.user_login,
      name: s.user_name,
      title: s.title,
      viewers: s.viewer_count,
      lang: s.language,
      thumbnail: s.thumbnail_url.replace("{width}", "440").replace("{height}", "248"),
    }))
    .sort((a, b) => b.viewers - a.viewers)
    .slice(0, 24);
}
