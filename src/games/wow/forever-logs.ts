import { cacheLife } from "next/cache";
import { wfetch } from "@/games/wow/http";
import { hasWclKey } from "@/games/wow/wcl";
import { wclSpecName } from "@/games/wow/forever-classes";

// Warcraft Logs for WoW Forever lives on its own host. Same API v2 (GraphQL) and the same client credentials, if the
// site exposes the API there: every call is defensive and returns null when it does not (pages then link to the site).
export const FOREVER_LOGS = "https://forever.warcraftlogs.com";

async function token(): Promise<string | null> {
  "use cache: remote";
  const id = process.env.WCL_CLIENT_ID;
  const secret = process.env.WCL_CLIENT_SECRET;
  if (!id || !secret) return null;
  try {
    const res = await wfetch(`${FOREVER_LOGS}/oauth/token`, {
      method: "POST",
      headers: { Authorization: `Basic ${Buffer.from(`${id}:${secret}`).toString("base64")}`, "Content-Type": "application/x-www-form-urlencoded" },
      body: "grant_type=client_credentials",
    });
    if (!res.ok) throw new Error(`Warcraft Logs Forever token ${res.status}`);
    const j = (await res.json()) as { access_token?: string };
    if (!j.access_token) return null;
    cacheLife({ stale: 60, revalidate: 3 * 3600, expire: 6 * 3600 });
    return j.access_token;
  } catch (e) {
    console.error(e);
    cacheLife("seconds");
    return null;
  }
}

async function gql<T>(query: string): Promise<T> {
  const t = await token();
  if (!t) throw new Error("Warcraft Logs Forever: no token");
  // The hourly budget is asked in the same request (it costs no point) and written to the server log, never anything secret.
  query = query.replace(/\}\s*$/, " rateLimitData { limitPerHour pointsSpentThisHour pointsResetIn } }");
  // The Forever host first; the main host is the documented public one, tried when Forever refuses (a 401 on Forever with
  // "the API key must be opted into the new API rate limits" means the key must be opted in at forever.warcraftlogs.com/profile).
  let res = await wfetch(`${FOREVER_LOGS}/api/v2/client`, { method: "POST", headers: { Authorization: `Bearer ${t}`, "Content-Type": "application/json" }, body: JSON.stringify({ query }) });
  if (!res.ok) {
    const why = (await res.text().catch(() => "")).slice(0, 200);
    res = await wfetch("https://www.warcraftlogs.com/api/v2/client", { method: "POST", headers: { Authorization: `Bearer ${t}`, "Content-Type": "application/json" }, body: JSON.stringify({ query }) });
    if (!res.ok) throw new Error(`Warcraft Logs Forever ${res.status}: ${why}`);
  }
  const j = (await res.json()) as { data?: T & { rateLimitData?: { limitPerHour?: number; pointsSpentThisHour?: number; pointsResetIn?: number } }; errors?: { message: string }[] };
  const rl = j.data?.rateLimitData;
  if (rl) console.info(`[wcl-quota] spent ${rl.pointsSpentThisHour}/${rl.limitPerHour} points this hour, reset in ${rl.pointsResetIn}s`);
  if (!j.data) throw new Error(`Warcraft Logs Forever: ${j.errors?.[0]?.message ?? "no data"}`);
  return j.data;
}

export type ForeverZone = { id: number; name: string; encounters: { id: number; name: string }[] };

/** Raid zones of WoW Forever with their bosses. Null when the API does not answer for Forever. */
export async function getForeverZones(): Promise<ForeverZone[] | null> {
  "use cache: remote";
  if (!hasWclKey()) return null;
  try {
    const d = await gql<{ worldData: { zones: ForeverZone[] } }>("{ worldData { zones { id name encounters { id name } } } }");
    const zones = d.worldData.zones.filter((z) => z.encounters.length > 0).sort((a, b) => b.id - a.id);
    if (zones.length) cacheLife("days");
    else cacheLife("minutes");
    return zones.length ? zones : null;
  } catch (e) {
    console.error(e);
    cacheLife("minutes");
    return null;
  }
}

export type ForeverRank = { name: string; amount: number; guild: string | null; server: string | null; region: string | null; ilvl: number | null; /** Start of the logged fight (ms). */ at?: number | null };

/** The best parses of one spec on one Forever boss (top 20). Null when unreachable. */
export async function getForeverTop(encounter: number, className: string, specName: string, metric: "dps" | "hps"): Promise<ForeverRank[] | null> {
  "use cache: remote";
  const safe = (s: string) => s.replace(/[^A-Za-z0-9_ -]/g, "");
  type Raw = { rankings?: { name?: string; amount?: number; guild?: { name?: string }; server?: { name?: string; region?: string }; bracketData?: number; startTime?: number }[] } | null;
  const rankings = (extra: string) => `characterRankings(className: "${safe(className)}", specName: "${safe(wclSpecName(specName))}", metric: ${metric}${extra})`;
  try {
    const id = Math.trunc(encounter);
    const d = await gql<{ worldData: { encounter: { characterRankings: unknown } } }>(`{ worldData { encounter(id: ${id}) { ${rankings("")} } } }`);
    let r = (d.worldData.encounter.characterRankings as Raw)?.rankings ?? [];
    if (r.length === 0) {
      // Empty with the default filter (latest partition, default difficulty): try every partition, and the same boss for all classes, and say what the zone offers.
      try {
        const all = await gql<{ worldData: { encounter: { all: unknown; any: unknown; zone?: { difficulties?: { id: number; name: string }[]; partitions?: { id: number; name: string; default?: boolean }[] } } } }>(
          `{ worldData { encounter(id: ${id}) { all: ${rankings(", partition: -1")} any: characterRankings(metric: ${metric}, partition: -1) zone { difficulties { id name } partitions { id name default } } } } }`,
        );
        const e = all.worldData.encounter;
        const n = (x: unknown) => (x as Raw)?.rankings?.length ?? 0;
        console.warn(`[wcl-diag] encounter ${id} ${className}/${specName}: default 0, all partitions ${n(e.all)}, any class all partitions ${n(e.any)}, difficulties ${JSON.stringify(e.zone?.difficulties ?? null)}, partitions ${JSON.stringify(e.zone?.partitions ?? null)}`);
        r = (e.all as Raw)?.rankings ?? [];
      } catch (e) {
        console.warn("[wcl-diag] second try failed", e instanceof Error ? e.message : e);
      }
    }
    if (r.length) cacheLife({ stale: 600, revalidate: 6 * 3600, expire: 24 * 3600 });
    else cacheLife({ stale: 300, revalidate: 3600, expire: 6 * 3600 });
    return r.slice(0, 20).flatMap((x) => (x.name && typeof x.amount === "number" ? [{ name: x.name, amount: Math.round(x.amount), guild: x.guild?.name ?? null, server: x.server?.name ?? null, region: x.server?.region?.toLowerCase() ?? null, ilvl: typeof x.bracketData === "number" ? x.bracketData : null, at: typeof x.startTime === "number" ? x.startTime : null }] : []));
  } catch (e) {
    console.error(e);
    cacheLife("minutes");
    return null;
  }
}
