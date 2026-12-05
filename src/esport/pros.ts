import { cacheLife } from "next/cache";

/**
 * Links a pro (Liquipedia name) to their aoe4world account, through aoe4world's esports leaderboard,
 * which stores each pro's Liquipedia name next to their profile id (about 350 players).
 * Tournament games are played in custom lobbies that aoe4world doesn't publish,
 * so the link leads to the pro's ranked games, which 1DIFF analyses like anyone's.
 */

type EsportsPlayer = { name: string; profile_id: number | null; liquipedia_name: string | null };

const norm = (s: string) => s.normalize("NFKC").replace(/_/g, " ").trim().toLowerCase();

/** The matching entry, by Liquipedia name first, then display name. Pure, for tests. */
export function pickPro(name: string, players: EsportsPlayer[]): number | null {
  const n = norm(name);
  const hit = players.find((p) => p.liquipedia_name && norm(p.liquipedia_name) === n) ?? players.find((p) => norm(p.name) === n);
  return hit?.profile_id ?? null;
}

/** "https://aoe4world.com/players/1102458-MarineLorD" → 1102458 (a link on the Liquipedia page). */
export function profileFromLinks(links: { url: string }[]): number | null {
  for (const l of links) {
    const m = l.url.match(/^https:\/\/aoe4world\.com\/players\/(\d+)/);
    if (m) return Number(m[1]);
  }
  return null;
}

const UA = { "User-Agent": "1DIFF/0.1 (https://replay-lab-phi.vercel.app; github.com/Papitiery-lab/replay-lab)", Accept: "application/json" };

async function esports(query: string): Promise<EsportsPlayer[]> {
  const res = await fetch(`https://aoe4world.com/api/v0/esports/leaderboards/1?${query}`, { headers: UA, signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(`aoe4world esports ${res.status}`);
  return ((await res.json()) as { players?: EsportsPlayer[] }).players ?? [];
}

/** The other way round: the Liquipedia name of a game account, when it belongs to a pro. Cached for a week. */
export async function proOfProfile(profileId: number): Promise<string | null> {
  "use cache";
  try {
    const hit = (await esports(`profile_ids=${profileId}`)).find((p) => p.profile_id === profileId);
    cacheLife("weeks");
    return hit?.liquipedia_name ?? null;
  } catch (e) {
    console.error(e);
    cacheLife("minutes");
    return null;
  }
}

/** aoe4world profile id of a pro, or null when aoe4world doesn't know them. One request, cached for a week. */
export async function proProfileId(liquipediaName: string): Promise<number | null> {
  "use cache";
  try {
    const players = await esports(`query=${encodeURIComponent(liquipediaName.replace(/_/g, " "))}`);
    cacheLife("weeks");
    return pickPro(liquipediaName, players);
  } catch (e) {
    console.error(e);
    cacheLife("minutes");
    return null;
  }
}
