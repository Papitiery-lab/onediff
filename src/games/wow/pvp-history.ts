import { after } from "next/server";
import { getDb } from "@/core/db";
import { PVP_BRACKETS } from "@/games/wow/blizzard";
import { getPvpSpecUsage, type PvpSpec } from "@/games/wow/pvp";

/** One spec of one ladder on one day, without its players (the history keeps the shape of the meta, a few KB a day). */
export type PvpDaySpec = { cls: string; spec: string; share: number; tier: PvpSpec["tier"]; winRate: number | null; horde: number | null; games: number };
export type PvpDay = { players: number; minRating: number; specs: PvpDaySpec[] };

/** What is kept of a ladder's spec usage. Pure. */
export function compactUsage(u: { players: number; minRating: number; specs: PvpSpec[] }): PvpDay {
  const r = (x: number | null, d: number) => (x === null ? null : Math.round(x * 10 ** d) / 10 ** d);
  return {
    players: u.players,
    minRating: u.minRating,
    specs: u.specs.map((s) => ({ cls: s.cls, spec: s.spec, share: r(s.share, 4) ?? 0, tier: s.tier, winRate: r(s.winRate, 4), horde: r(s.horde, 3), games: s.games })),
  };
}

/** Today in Paris, as YYYY-MM-DD. */
export const parisDay = (now = new Date()): string => new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Paris" }).format(now);

let doneDay = "";
let running = false;

/**
 * Keeps today's snapshot of every ladder (once a day, no scheduled job): the first visit of a WoW PvP page of the day starts it
 * after the page is sent. It only reads what the pages already compute (cached), so it adds no Blizzard or Warcraft Logs call of its own
 * beyond the ladders nobody opened yet that day.
 */
export function recordPvpDay(region = "eu"): void {
  const day = parisDay();
  if (doneDay === day || running) return;
  running = true;
  after(async () => {
    try {
      const db = await getDb().catch(() => null);
      if (!db) return;
      const have = await db.query<{ bracket: string }>(`SELECT bracket FROM wow_pvp_history WHERE day = $1::date AND region = $2`, [day, region]);
      const got = new Set(have.map((h) => h.bracket));
      for (const b of PVP_BRACKETS) {
        if (got.has(b)) continue;
        const usage = await getPvpSpecUsage(b, region);
        if (!usage) continue;
        await db.query(`INSERT INTO wow_pvp_history (day, bracket, region, data) VALUES ($1::date, $2, $3, $4::jsonb) ON CONFLICT DO NOTHING`, [day, b, region, JSON.stringify(compactUsage(usage))]);
        got.add(b);
      }
      if (PVP_BRACKETS.every((b) => got.has(b))) doneDay = day;
    } catch (e) {
      console.error(e);
    } finally {
      running = false;
    }
  });
}

/** The saved days of a ladder, oldest first (for the evolution curve and the trend arrow). */
export async function getPvpHistory(bracket: string, region = "eu"): Promise<{ day: string; data: PvpDay }[]> {
  const db = await getDb().catch(() => null);
  if (!db) return [];
  const rows = await db.query<{ day: string; data: PvpDay }>(`SELECT to_char(day, 'YYYY-MM-DD') AS day, data FROM wow_pvp_history WHERE bracket = $1 AND region = $2 ORDER BY day`, [bracket, region]);
  return rows;
}
