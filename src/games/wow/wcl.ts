import { wfetch } from "@/games/wow/http";
import { cacheLife } from "next/cache";
import { toPlayers, type RankedPlayer } from "./builds";
import { realZones } from "./raid-sample";
import { aggregateConsumables, toPlayerAuras, type Consumables, type PlayerAuras } from "./consumables";

// Warcraft Logs API v2 (GraphQL, https://www.warcraftlogs.com/api/docs). Client credentials with the 1DIFF client
// (WCL_CLIENT_ID / WCL_CLIENT_SECRET). Terms: credit Warcraft Logs with a visible link, no permanent copy of the data
// (everything here is cached for hours only), reasonable volume (3 600 points an hour by default).
export const WCL = "https://www.warcraftlogs.com";
export const hasWclKey = () => Boolean(process.env.WCL_CLIENT_ID && process.env.WCL_CLIENT_SECRET);

async function token(): Promise<string | null> {
  "use cache: remote";
  const id = process.env.WCL_CLIENT_ID;
  const secret = process.env.WCL_CLIENT_SECRET;
  if (!id || !secret) return null;
  try {
    const res = await wfetch(`${WCL}/oauth/token`, {
      method: "POST",
      headers: { Authorization: `Basic ${Buffer.from(`${id}:${secret}`).toString("base64")}`, "Content-Type": "application/x-www-form-urlencoded" },
      body: "grant_type=client_credentials",
    });
    if (!res.ok) throw new Error(`Warcraft Logs token ${res.status}`);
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
  if (!t) throw new Error("Warcraft Logs: no token");
  const res = await wfetch(`${WCL}/api/v2/client`, { method: "POST", headers: { Authorization: `Bearer ${t}`, "Content-Type": "application/json" }, body: JSON.stringify({ query }) });
  if (!res.ok) throw new Error(`Warcraft Logs ${res.status}`);
  const j = (await res.json()) as { data?: T; errors?: { message: string }[] };
  if (!j.data) throw new Error(`Warcraft Logs: ${j.errors?.[0]?.message ?? "no data"}`);
  return j.data;
}

export type WclSpec = { slug: string; name: string };
export type WclClass = { slug: string; name: string; specs: WclSpec[] };

/** Classes and specs, with the slugs Warcraft Logs filters on. */
export async function getClasses(): Promise<WclClass[] | null> {
  "use cache: remote";
  try {
    const d = await gql<{ gameData: { classes: { slug: string; name: string; specs: WclSpec[] }[] } }>("{ gameData { classes { slug name specs { slug name } } } }");
    cacheLife("days");
    return d.gameData.classes.map((c) => ({ slug: c.slug, name: c.name, specs: c.specs }));
  } catch (e) {
    console.error(e);
    cacheLife("minutes");
    return null;
  }
}

export type WclZone = { id: number; name: string; encounters: { id: number; name: string }[] };

/** The zones of the newest expansion (raids and Mythic+ seasons), newest first. See realZones for what is left out. */
export async function getZones(): Promise<WclZone[] | null> {
  "use cache: remote";
  try {
    const d = await gql<{ worldData: { expansions: { id: number; zones: WclZone[] }[] } }>("{ worldData { expansions { id zones { id name encounters { id name } } } } }");
    const latest = [...d.worldData.expansions].sort((a, b) => b.id - a.id)[0];
    cacheLife("days");
    return realZones(latest?.zones ?? []);
  } catch (e) {
    console.error(e);
    cacheLife("minutes");
    return null;
  }
}

/** Common specs asked on a zone to know whether it has rankings. */
const PROBES = [["Mage", "Frost"], ["Hunter", "BeastMastery"], ["Warrior", "Fury"]] as const;

/**
 * The zones that have rankings, in the order given: a probe on the first two bosses of each with a few common specs, no combatant info (cheap).
 * Zones that are just announced (a new raid, a coming Mythic+ season) have none, and must not be offered. EVERY zone is asked: only the first six
 * used to be, on one boss and one spec, and the current raid was not among them. A zone that can't be asked is kept, so a failure hides nothing.
 */
export async function rankedZones(zones: WclZone[]): Promise<WclZone[]> {
  "use cache: remote";
  let failed = false;
  const counts = await Promise.all(
    zones.map(async (z) => {
      const ask = z.encounters.slice(0, 2).flatMap((e, i) => PROBES.map(([cls, spec], j) => `p${i}${j}: encounter(id: ${Math.trunc(e.id)}) { characterRankings(className: "${cls}", specName: "${spec}", metric: dps) }`));
      try {
        const d = await gql<{ worldData: Record<string, { characterRankings?: { rankings?: unknown[] } | null } | null> }>(`{ worldData { ${ask.join(" ")} } }`);
        return Object.values(d.worldData).reduce((n, x) => n + (x?.characterRankings?.rankings?.length ?? 0), 0);
      } catch (e) {
        console.error(e);
        failed = true;
        return -1;
      }
    }),
  );
  console.log(`[wcl-zones] ${zones.map((z, i) => `${z.id} ${z.name} (${z.encounters.length} bosses): ${counts[i]}`).join(" | ")}`);
  if (failed) cacheLife("minutes");
  else cacheLife("hours");
  return zones.filter((_, i) => counts[i] !== 0);
}

/** The best players of a spec on one encounter, with their talents and gear. Null when unreachable. */
export async function getEncounterTop(encounter: number, className: string, specName: string, metric: "dps" | "hps"): Promise<RankedPlayer[] | null> {
  "use cache: remote";
  const safe = (s: string) => s.replace(/[^A-Za-z0-9_-]/g, "");
  try {
    const d = await gql<{ worldData: { encounter: { characterRankings: unknown } } }>(
      `{ worldData { encounter(id: ${Math.trunc(encounter)}) { characterRankings(className: "${safe(className)}", specName: "${safe(specName)}", metric: ${metric}, includeCombatantInfo: true) } } }`,
    );
    cacheLife({ stale: 600, revalidate: 6 * 3600, expire: 24 * 3600 });
    return toPlayers(d.worldData.encounter.characterRankings);
  } catch (e) {
    console.error(e);
    cacheLife("minutes");
    return null;
  }
}

export type CharacterLogs = { best: number | null; median: number | null; bosses: { name: string; percent: number; kills: number; spec: string }[] };

/** Warcraft Logs ranking of one character (best and median percentile, per boss) in the latest raid zone. Null when unknown or unreachable. */
export async function getCharacterLogs(region: string, realmSlug: string, name: string): Promise<CharacterLogs | null> {
  "use cache";
  if (!hasWclKey()) return null;
  try {
    const esc = (v: string) => v.replace(/["\\]/g, "");
    const d = await gql<{ characterData?: { character?: { zoneRankings?: unknown } | null } }>(
      `{ characterData { character(name: "${esc(name)}", serverSlug: "${esc(realmSlug)}", serverRegion: "${esc(region)}") { zoneRankings } } }`,
    );
    const z = d.characterData?.character?.zoneRankings as { bestPerformanceAverage?: number; medianPerformanceAverage?: number; rankings?: { encounter?: { name?: string }; rankPercent?: number | null; totalKills?: number; spec?: string }[] } | null | undefined;
    if (!z) {
      cacheLife("minutes");
      return null;
    }
    cacheLife("hours");
    return {
      best: typeof z.bestPerformanceAverage === "number" ? Math.round(z.bestPerformanceAverage) : null,
      median: typeof z.medianPerformanceAverage === "number" ? Math.round(z.medianPerformanceAverage) : null,
      bosses: (z.rankings ?? []).flatMap((r) => (r.encounter?.name && typeof r.rankPercent === "number" ? [{ name: r.encounter.name, percent: Math.round(r.rankPercent), kills: r.totalKills ?? 0, spec: r.spec ?? "" }] : [])),
    };
  } catch (e) {
    console.error(e);
    cacheLife("minutes");
    return null;
  }
}

/**
 * Flask, food, rune and oil of the best players of a spec on one encounter (Warcraft Logs). ONE cache entry per encounter and spec (24 h):
 * 1 rankings query, then 1 query per report for the 12 best players (name list plus combatant info of their fight). Null when unreachable.
 */
export async function getSpecConsumables(encounter: number, className: string, specName: string, metric: "dps" | "hps"): Promise<Consumables | null> {
  "use cache: remote";
  const safe = (s: string) => s.replace(/[^A-Za-z0-9_-]/g, "");
  try {
    const d = await gql<{ worldData: { encounter: { characterRankings: { rankings?: { name?: string; report?: { code?: string; fightID?: number } }[] } } } }>(
      `{ worldData { encounter(id: ${Math.trunc(encounter)}) { characterRankings(className: "${safe(className)}", specName: "${safe(specName)}", metric: ${metric}) } } }`,
    );
    const refs = (d.worldData.encounter.characterRankings.rankings ?? []).flatMap((r) => (r.name && r.report?.code && typeof r.report.fightID === "number" ? [{ name: r.name, code: safe(r.report.code), fight: Math.trunc(r.report.fightID) }] : [])).slice(0, 12);
    const players: PlayerAuras[] = [];
    for (const ref of refs) {
      const r = await gql<{ reportData: { report: unknown } }>(
        `{ reportData { report(code: "${ref.code}") { masterData { actors(type: "Player") { id name } } events(dataType: CombatantInfo, fightIDs: [${ref.fight}], limit: 100) { data } } } }`,
      ).catch(() => null);
      const mine = toPlayerAuras(r?.reportData.report).find((p) => p.name === ref.name);
      if (mine) players.push(mine);
    }
    if (players.length < 3) throw new Error(`[wcl-consumables] encounter ${encounter} ${className} ${specName}: ${refs.length} fights listed, ${players.length} readable`);
    cacheLife({ stale: 600, revalidate: 24 * 3600, expire: 48 * 3600 });
    return aggregateConsumables(players);
  } catch (e) {
    console.error(e);
    cacheLife("minutes");
    return null;
  }
}
