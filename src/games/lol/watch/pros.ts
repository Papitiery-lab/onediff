import { cacheLife } from "next/cache";
import { cargo } from "../leaguepedia/cargo";
import { getAccount, getMatch, getMatchIds } from "../riot/client";
import type { RawMatch, RawParticipant } from "../riot/match";
import { type Platform } from "../riot/regions";
import { offsetSeconds, twitchReplayUrl } from "@/games/aoe4/watch/replay";
import { twitchVods } from "@/games/aoe4/watch/twitch";

export type ProStreamer = {
  name: string;
  team: string;
  twitch: string;
  platform: Platform;
  gameName: string;
  tagLine: string;
  last: { m: RawMatch; me: RawParticipant } | null;
  /** Twitch replay at the right second, when the game was streamed and a Twitch key is set. */
  replay: string | null;
};

const SERVERS: Record<string, Platform> = { EUW: "euw1", KR: "kr", NA: "na1" };

/** Riot IDs ("Name#TAG") out of Leaguepedia's SoloqueueIds text, which groups them under "'''EUW:'''" headings, split by <br>. */
export function parseSoloIds(raw: string): { platform: Platform; gameName: string; tagLine: string }[] {
  const out: { platform: Platform; gameName: string; tagLine: string }[] = [];
  let region = "";
  for (const part of raw.split(/<br\s*\/?>|\n/)) {
    const head = /'''\s*([A-Z]{2,4}):?\s*'''\s*:?\s*(.*)$/.exec(part);
    let rest = part;
    if (head) {
      region = head[1];
      rest = head[2];
    }
    const hit = /^\s*(.+)#([A-Za-z0-9]{2,5})\s*$/.exec(rest.replace(/'''/g, ""));
    const platform = SERVERS[region];
    if (hit && platform) out.push({ platform, gameName: hit[1].trim(), tagLine: hit[2] });
  }
  return out;
}

const twitchLogin = (url: string) => /twitch\.tv\/([\w]+)/i.exec(url)?.[1] ?? null;

/** Pros who stream on Twitch (Leaguepedia) with their latest solo-queue game. Kept 15 minutes; a few players only (a personal Riot key allows 100 calls per 2 minutes). */
export async function proStreamers(count = 6): Promise<ProStreamer[]> {
  "use cache: remote";
  cacheLife({ stale: 600, revalidate: 900, expire: 86400 });
  try {
    const rows = await cargo(
      {
        tables: "Players",
        fields: "Player, Team, Stream, SoloqueueIds",
        where: 'IsRetired=0 AND Stream LIKE "%twitch.tv%" AND SoloqueueIds LIKE "%#%" AND Role IN ("Top","Jungle","Mid","Bot","Support") AND Team <> ""',
        limit: "100",
      },
      500,
    );
    const picks = rows
      .map((r) => ({ r, ids: parseSoloIds(r.SoloqueueIds ?? "") }))
      .map(({ r, ids }) => ({ name: r.Player, team: r.Team, twitch: twitchLogin(r.Stream ?? ""), id: ids.find((i) => i.platform === "euw1") ?? ids[0] }))
      .filter((p): p is typeof p & { twitch: string; id: NonNullable<typeof p.id> } => !!p.twitch && !!p.id)
      .slice(0, count + 6);
    const out: ProStreamer[] = [];
    for (const p of picks) {
      if (out.length >= count) break;
      const acc = await getAccount(p.id.platform, p.id.gameName, p.id.tagLine).catch(() => null);
      if (!acc) continue;
      const ids = await getMatchIds(p.id.platform, acc.puuid, 1, 420).catch(() => []);
      const m = ids[0] ? await getMatch(p.id.platform, ids[0]).catch(() => null) : null;
      const me = m?.info.participants.find((x) => x.puuid === acc.puuid);
      let replay: string | null = null;
      if (m) {
        const startedAt = new Date(m.info.gameCreation).toISOString();
        const vod = (await twitchVods(p.twitch)).find((v) => Date.parse(v.published) <= m.info.gameCreation && m.info.gameCreation < Date.parse(v.published) + v.seconds * 1000);
        if (vod) replay = twitchReplayUrl(vod.id, offsetSeconds(startedAt, vod.published));
      }
      out.push({ name: p.name, team: p.team, twitch: p.twitch, platform: p.id.platform, gameName: acc.gameName, tagLine: acc.tagLine, last: m && me ? { m, me } : null, replay });
    }
    return out;
  } catch (e) {
    console.error(e);
    cacheLife("minutes");
    return [];
  }
}

