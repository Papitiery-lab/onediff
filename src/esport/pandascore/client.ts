import { cacheLife } from "next/cache";
import type { PredMatch } from "@/core/predictions/games";

/**
 * PandaScore, free "schedules and results" plan (1 000 requests an hour, 60 a minute): match calendars and results
 * for CS2 and Valorant. Everything is cached, and the token stays on the server (PANDASCORE_TOKEN).
 */
export type PandaGame = "cs2" | "valorant";
export const PANDA_GAMES: PandaGame[] = ["cs2", "valorant"];
export const isPandaGame = (g: unknown): g is PandaGame => PANDA_GAMES.includes(g as PandaGame);
export const pandaEnabled = () => Boolean(process.env.PANDASCORE_TOKEN);

/** Path prefix of each game in the PandaScore API. */
const PATH: Record<PandaGame, string> = { cs2: "csgo", valorant: "valorant" };

export type PandaMatch = PredMatch & { label: string | null; tier: string | null };

type Raw = {
  id?: number;
  scheduled_at?: string | null;
  begin_at?: string | null;
  status?: string;
  winner_id?: number | null;
  opponents?: { opponent?: { id?: number; name?: string; image_url?: string | null } }[];
  league?: { name?: string } | null;
  serie?: { full_name?: string; name?: string } | null;
  tournament?: { tier?: string | null } | null;
};

/** One PandaScore match as a prediction match. Cancelled and postponed matches have no result and are left out by the caller. */
export function parsePandaMatch(r: Raw): PandaMatch | null {
  const names = (r.opponents ?? []).map((o) => o.opponent?.name ?? null);
  const ids = (r.opponents ?? []).map((o) => o.opponent?.id ?? null);
  if (!r.id || names.length > 2) return null;
  const winnerSide = r.winner_id != null ? ids.indexOf(r.winner_id) : -1;
  const label = [r.league?.name, r.serie?.full_name ?? r.serie?.name].filter(Boolean).join(" · ") || null;
  return {
    key: String(r.id),
    date: r.scheduled_at ?? r.begin_at ?? null,
    opponents: [names[0] ?? null, names[1] ?? null],
    logos: [r.opponents?.[0]?.opponent?.image_url ?? null, r.opponents?.[1]?.opponent?.image_url ?? null],
    winner: winnerSide === 0 ? 1 : winnerSide === 1 ? 2 : 0,
    games: [],
    label,
    tier: r.tournament?.tier ?? null,
  };
}

async function call(game: PandaGame, path: string, query: Record<string, string>): Promise<PandaMatch[]> {
  const token = process.env.PANDASCORE_TOKEN;
  if (!token) return [];
  const url = new URL(`https://api.pandascore.co/${PATH[game]}/${path}`);
  for (const [k, v] of Object.entries(query)) url.searchParams.set(k, v);
  const res = await fetch(url, { headers: { Authorization: `Bearer ${token}`, Accept: "application/json" }, signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(`PandaScore ${res.status} on ${PATH[game]}/${path}`);
  const rows = (await res.json()) as Raw[];
  return rows.flatMap((r) => (r.status === "canceled" || r.status === "postponed" ? [] : (parsePandaMatch(r) ?? [])));
}

/** The next matches of a game, soonest first, then the running ones: what is open for votes. Refreshed every few minutes. */
export async function pandaUpcoming(game: PandaGame): Promise<PandaMatch[] | null> {
  "use cache: remote";
  cacheLife({ stale: 120, revalidate: 300, expire: 3600 });
  try {
    return await call(game, "matches/upcoming", { sort: "scheduled_at", "page[size]": "100" });
  } catch (e) {
    console.error(e);
    cacheLife("minutes");
    return null;
  }
}

/** Matches by id, with their result when played: used to settle votes. Past matches never change, so they stay cached longer. */
export async function pandaPastByIds(game: PandaGame, ids: string[]): Promise<PandaMatch[] | null> {
  "use cache: remote";
  cacheLife({ stale: 300, revalidate: 900, expire: 86400 });
  if (ids.length === 0) return [];
  try {
    return await call(game, "matches/past", { "filter[id]": ids.slice(0, 100).join(","), "page[size]": "100" });
  } catch (e) {
    console.error(e);
    cacheLife("minutes");
    return null;
  }
}
