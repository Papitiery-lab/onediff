/**
 * Replay links at the right moment. A game starts at `startedAt`; a replay (Twitch VOD or YouTube stream
 * video) started at `replayStart`: the game is `offset` seconds in. Pure, for tests.
 */

export const offsetSeconds = (startedAt: string, replayStart: string): number => Math.max(0, Math.round((Date.parse(startedAt) - Date.parse(replayStart)) / 1000));

/** Twitch wants "1h2m3s". Starts a few seconds early so the opening is not cut. */
export function twitchStamp(seconds: number): string {
  const s = Math.max(0, seconds - 5);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return `${h ? `${h}h` : ""}${h || m ? `${m}m` : ""}${s % 60}s`;
}

/**
 * Both are https links that the Twitch and YouTube apps claim when installed (App Links on Android,
 * universal links on iOS, the desktop apps), so a tap opens the app at the right second instead of the website.
 */
export const twitchReplayUrl = (videoId: string, seconds: number) => `https://www.twitch.tv/videos/${videoId}?t=${twitchStamp(seconds)}`;
export const youtubeReplayUrl = (videoId: string, seconds: number) => `https://youtu.be/${videoId}?t=${Math.max(0, seconds - 5)}`;

/**
 * The stream video of a YouTube channel that was running when a game started: the latest one published
 * before the game, if the game is within `maxHours` of its start. A video is "published" when the stream
 * starts, so this is accurate to a few minutes at best: the page says "environ".
 */
export function videoAt<V extends { published?: string }>(videos: V[], startedAt: string, maxHours = 10): V | null {
  const t = Date.parse(startedAt);
  const hit = videos
    .filter((v) => v.published && Date.parse(v.published) <= t && t - Date.parse(v.published) < maxHours * 3600 * 1000)
    .sort((a, b) => Date.parse(b.published!) - Date.parse(a.published!))[0];
  return hit ?? null;
}
