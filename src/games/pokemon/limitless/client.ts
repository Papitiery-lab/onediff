import { cacheLife } from "next/cache";

// Limitless VGC public API (https://play.limitlesstcg.com/api): tournaments and, when the organiser published
// them, the team lists. No key. One call per tournament page, cached for hours.
const API = "https://play.limitlesstcg.com/api";
export const LIMITLESS = "https://play.limitlesstcg.com";
const USER_AGENT = "1DIFF/0.1 (https://onediff.app)";

export type Tournament = { id: string; name: string; date: string; format: string; players: number };
export type TeamMember = { id: string; name: string; item: string | null; ability: string | null; attacks: string[]; nature: string | null; tera?: string | null };
export type Standing = {
  placing: number | null;
  player: string;
  name: string;
  country: string | null;
  record: { wins: number; losses: number; ties: number };
  decklist: TeamMember[] | null;
};
export type TournamentPage = Tournament & { organizer: string | null; online: boolean | null; hasTeams: boolean; standings: Standing[] };

async function api<T>(path: string): Promise<T> {
  const res = await fetch(`${API}${path}`, { headers: { "User-Agent": USER_AGENT, Accept: "application/json" } });
  if (!res.ok) throw new Error(`Limitless ${res.status} on ${path}`);
  return (await res.json()) as T;
}

/** The latest VGC tournaments with the most players first within `limit` recent ones. Null when Limitless is down. */
export async function getTournaments(limit = 100): Promise<Tournament[] | null> {
  "use cache: remote";
  try {
    const list = await api<Tournament[]>(`/tournaments?game=VGC&limit=${limit}`);
    cacheLife("hours");
    return list.map((t) => ({ id: t.id, name: t.name, date: t.date, format: t.format, players: t.players }));
  } catch (e) {
    console.error(e);
    cacheLife("minutes");
    return null;
  }
}

/** A tournament with its top 32 and their teams. */
export async function getTournament(id: string): Promise<TournamentPage | null> {
  "use cache: remote";
  if (!/^[a-f0-9]{24}$/.test(id)) return null;
  try {
    const [d, s] = await Promise.all([
      api<{ id: string; name: string; date: string; format: string; players: number; organizer?: { name: string }; decklists?: boolean; isOnline?: boolean }>(`/tournaments/${id}/details`),
      api<Standing[]>(`/tournaments/${id}/standings`),
    ]);
    cacheLife("hours");
    return {
      id: d.id,
      name: d.name,
      date: d.date,
      format: d.format,
      players: d.players,
      organizer: d.organizer?.name ?? null,
      online: d.isOnline ?? null,
      hasTeams: !!d.decklists,
      standings: s
        .map((r) => ({ placing: r.placing ?? null, player: r.player, name: r.name, country: r.country ?? null, record: r.record, decklist: r.decklist ?? null }))
        .sort((a, b) => (a.placing ?? 9999) - (b.placing ?? 9999))
        .slice(0, 32),
    };
  } catch (e) {
    console.error(e);
    cacheLife("minutes");
    return null;
  }
}

/** A pairing of a round, as the public API lists it. `winner` names the winner's id; anything else is a draw or no result yet. */
export type Pairing = { phase: number; round: number; table: number; player1: string; player2: string; winner: string | null };

const idOf = (x: unknown): string => (typeof x === "string" || typeof x === "number" ? String(x) : x && typeof x === "object" ? String((x as { id?: unknown; player?: unknown }).id ?? (x as { player?: unknown }).player ?? "") : "");

/** The pairings of a tournament (only the rounds already paired). Null when Limitless is down; [] when it has none. */
export async function getPairings(id: string): Promise<Pairing[] | null> {
  "use cache: remote";
  if (!/^[a-f0-9]{24}$/.test(id)) return null;
  try {
    const raw = await api<Record<string, unknown>[]>(`/tournaments/${id}/pairings`);
    cacheLife("minutes");
    return raw
      .map((r) => {
        const p1 = idOf(r.player1);
        const p2 = idOf(r.player2);
        const w = idOf(r.winner);
        return { phase: Number(r.phase) || 1, round: Number(r.round) || 0, table: Number(r.table) || 0, player1: p1, player2: p2, winner: w && (w === p1 || w === p2) ? w : null };
      })
      .filter((x) => x.player1 && x.player2);
  } catch (e) {
    console.error(e);
    cacheLife("minutes");
    return null;
  }
}
