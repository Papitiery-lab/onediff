import { cacheLife } from "next/cache";

/**
 * Twitch replays (VODs) of a channel, with their start time. Twitch only gives them through its API, which wants
 * a free application key: TWITCH_CLIENT_ID and TWITCH_CLIENT_SECRET (dev.twitch.tv/console). Without them
 * this returns nothing and the page links to the channel instead.
 */
export type TwitchVod = { id: string; published: string; seconds: number };

const ID = process.env.TWITCH_CLIENT_ID;
const SECRET = process.env.TWITCH_CLIENT_SECRET;
export const twitchEnabled = Boolean(ID && SECRET);

async function token(): Promise<string> {
  "use cache: remote";
  cacheLife("hours");
  const res = await fetch(`https://id.twitch.tv/oauth2/token?client_id=${ID}&client_secret=${SECRET}&grant_type=client_credentials`, { method: "POST" });
  if (!res.ok) throw new Error(`Twitch token ${res.status}`);
  return ((await res.json()) as { access_token: string }).access_token;
}

const length = (d: string) => {
  const m = d.match(/(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?/);
  return Number(m?.[1] ?? 0) * 3600 + Number(m?.[2] ?? 0) * 60 + Number(m?.[3] ?? 0);
};

/** Latest archived streams of a channel (up to 20). */
export async function twitchVods(login: string): Promise<TwitchVod[]> {
  "use cache: remote";
  if (!twitchEnabled) {
    cacheLife("hours");
    return [];
  }
  try {
    const headers = { "Client-Id": ID!, Authorization: `Bearer ${await token()}` };
    const user = (await (await fetch(`https://api.twitch.tv/helix/users?login=${encodeURIComponent(login)}`, { headers })).json()) as { data?: { id: string }[] };
    const uid = user.data?.[0]?.id;
    if (!uid) {
      // A login Twitch does not know (renamed, banned, mistyped): nothing to list, no error to report. Checked again in a day.
      cacheLife("days");
      return [];
    }
    const vids = (await (await fetch(`https://api.twitch.tv/helix/videos?user_id=${uid}&type=archive&first=20`, { headers })).json()) as {
      data?: { id: string; created_at: string; duration: string }[];
    };
    cacheLife("hours");
    return (vids.data ?? []).map((v) => ({ id: v.id, published: v.created_at, seconds: length(v.duration) }));
  } catch (e) {
    console.error(e);
    cacheLife("minutes");
    return [];
  }
}

/** One authenticated Twitch Helix GET (path starts with "/helix/…"); null when no key is set or Twitch fails. */
export async function twitchApi<T>(path: string): Promise<T | null> {
  if (!twitchEnabled) return null;
  try {
    const res = await fetch(`https://api.twitch.tv${path}`, { headers: { "Client-Id": ID!, Authorization: `Bearer ${await token()}` } });
    if (!res.ok) throw new Error(`Twitch ${res.status} on ${path}`);
    return (await res.json()) as T;
  } catch (e) {
    console.error(e);
    return null;
  }
}
