import { cacheLife } from "next/cache";
import { champKey, PRO_ROLES, proTierList, type ProPick, type ProRow } from "./pro";
import type { Role } from "./stats";

// Leaguepedia (lol.fandom.com) Cargo API, no key. Content under CC BY-SA 3.0:
// the page names the source. Few requests, kept for hours.
// https://lol.fandom.com/wiki/Help:Leaguepedia_API

const API = "https://lol.fandom.com/api.php";
const UA = "1DIFF (onediff.app; site non commercial)";
export const PRO_DAYS = 30;

/** Fun events (casters, streamers, all-stars) say nothing about the meta. */
const NOT_FUN = ["Caster", "Streamer", "Showmatch", "All-Star", "Charity"].map((w) => `SG.Tournament NOT LIKE "%${w}%"`).join(" AND ");

type Row = Record<string, string>;

async function cargo(params: Record<string, string>): Promise<Row[]> {
  const out: Row[] = [];
  for (let offset = 0; offset < 5000; offset += 500) {
    const q = new URLSearchParams({ action: "cargoquery", format: "json", limit: "500", offset: String(offset), ...params });
    const res = await fetch(`${API}?${q}`, { cache: "no-store", headers: { "User-Agent": UA } });
    if (!res.ok) throw new Error(`Leaguepedia ${res.status}`);
    const j = (await res.json()) as { cargoquery?: { title: Row }[]; error?: { info?: string } };
    if (j.error) throw new Error(`Leaguepedia : ${j.error.info ?? "erreur"}`);
    const rows = (j.cargoquery ?? []).map((r) => r.title);
    out.push(...rows);
    if (rows.length < 500) break;
  }
  return out;
}

const SPSG = { tables: "ScoreboardPlayers=SP,ScoreboardGames=SG", join_on: "SP.GameId=SG.GameId" };

export type ProData = {
  games: number;
  draftGames: number;
  days: number;
  tournaments: { name: string; games: number }[];
  rows: ProRow[];
};

/** Parses the Cargo answers; kept apart so tests can run it on saved answers. */
export function buildProData(
  r: { games: Row[]; picks: Row[]; wins: Row[]; bans: Row[]; history: Row[] },
  days = PRO_DAYS,
): ProData {
  const tournaments = r.games
    .map((g) => ({ name: g.Tournament, games: Number(g.N) }))
    .filter((t) => t.name && t.games > 0)
    .sort((a, b) => b.games - a.games);
  const games = tournaments.reduce((s, t) => s + t.games, 0);
  const winsOf = new Map(r.wins.map((w) => [`${champKey(w.Champion)}:${w.Role}`, Number(w.N)]));
  const picks: ProPick[] = r.picks
    .filter((p) => p.Champion && PRO_ROLES[p.Role])
    .map((p) => ({
      champion: p.Champion,
      role: PRO_ROLES[p.Role],
      games: Number(p.N),
      wins: winsOf.get(`${champKey(p.Champion)}:${p.Role}`) ?? 0,
    }));
  const bans = new Map<string, number>();
  const names = new Map<string, string>();
  let draftGames = 0;
  for (const g of r.bans) {
    if (!g.Team1Ban1 && !g.Team2Ban1) continue;
    draftGames++;
    // A champion banned twice in one draft (it can't be) or "None" (skipped ban) is ignored.
    const seen = new Set<string>();
    for (const side of [1, 2])
      for (let i = 1; i <= 5; i++) {
        const name = g[`Team${side}Ban${i}`];
        if (!name || name === "None") continue;
        const k = champKey(name);
        if (seen.has(k)) continue;
        seen.add(k);
        names.set(k, name);
        bans.set(k, (bans.get(k) ?? 0) + 1);
      }
  }
  const hint = new Map<string, { role: Role; n: number }>();
  for (const h of r.history) {
    const role = PRO_ROLES[h.Role];
    const k = champKey(h.Champion ?? "");
    if (!role || !k) continue;
    const n = Number(h.N);
    if ((hint.get(k)?.n ?? 0) < n) hint.set(k, { role, n });
  }
  const roleHint = new Map([...hint].map(([k, v]) => [k, v.role]));
  return { games, draftGames, days, tournaments, rows: proTierList(picks, bans, games, roleHint, names, draftGames) };
}

/** Pro tier list of the last PRO_DAYS days, or null when Leaguepedia can't be read. */
export async function getProTierList(): Promise<ProData | null> {
  "use cache: remote";
  cacheLife({ stale: 3600, revalidate: 6 * 3600, expire: 2 * 86400 });
  const day = (d: number) => new Date(Date.now() - d * 86400_000).toISOString().slice(0, 10);
  const since = `SG.DateTime_UTC > "${day(PRO_DAYS)}" AND ${NOT_FUN}`;
  try {
    // One after the other: Leaguepedia asks API users not to hit it in parallel.
    const games = await cargo({ tables: "ScoreboardGames=SG", fields: "SG.Tournament, COUNT(*)=N", where: since, group_by: "SG.Tournament" });
    const picks = await cargo({ ...SPSG, fields: "SP.Champion, SP.Role, COUNT(*)=N", where: since, group_by: "SP.Champion, SP.Role" });
    const wins = await cargo({
      ...SPSG,
      fields: "SP.Champion, SP.Role, COUNT(*)=N",
      where: `${since} AND SP.PlayerWin="Yes"`,
      group_by: "SP.Champion, SP.Role",
    });
    const bans = await cargo({
      tables: "PicksAndBansS7=PB,ScoreboardGames=SG",
      join_on: "PB.GameId=SG.GameId",
      fields: [1, 2].flatMap((s) => [1, 2, 3, 4, 5].map((i) => `PB.Team${s}Ban${i}`)).join(", "),
      where: since,
    });
    const history = await cargo({
      ...SPSG,
      fields: "SP.Champion, SP.Role, COUNT(*)=N",
      where: `SG.DateTime_UTC > "${day(365)}"`,
      group_by: "SP.Champion, SP.Role",
    });
    const data = buildProData({ games, picks, wins, bans, history });
    return data.games > 0 ? data : null;
  } catch (e) {
    console.error(e);
    return null;
  }
}
