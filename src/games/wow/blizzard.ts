import { cacheLife } from "next/cache";

// Blizzard Game Data / Profile API, Retail only: namespace profile-{region}. Client credentials flow with the 1DIFF client
// (BLIZZARD_CLIENT_ID / BLIZZARD_CLIENT_SECRET). WoW Forever has no namespace yet (checked 07/12): nothing to read there.
export const hasBlizzardKey = () => Boolean(process.env.BLIZZARD_CLIENT_ID && process.env.BLIZZARD_CLIENT_SECRET);

async function token(): Promise<string | null> {
  "use cache: remote";
  const id = process.env.BLIZZARD_CLIENT_ID;
  const secret = process.env.BLIZZARD_CLIENT_SECRET;
  if (!id || !secret) return null;
  try {
    const res = await fetch("https://oauth.battle.net/token", {
      method: "POST",
      headers: { Authorization: `Basic ${Buffer.from(`${id}:${secret}`).toString("base64")}`, "Content-Type": "application/x-www-form-urlencoded" },
      body: "grant_type=client_credentials",
    });
    if (!res.ok) throw new Error(`Blizzard token ${res.status}`);
    const j = (await res.json()) as { access_token?: string; expires_in?: number };
    if (!j.access_token) return null;
    // The token lives about a day: keep it for a few hours.
    cacheLife({ stale: 60, revalidate: 3 * 3600, expire: 6 * 3600 });
    return j.access_token;
  } catch (e) {
    console.error(e);
    cacheLife("seconds");
    return null;
  }
}

export type BlizzardCharacter = { name: string; level: number; cls: string; race: string; spec: string | null; ilvl: number | null; faction: string; realm: string; guild: string | null; achievements: number | null };

/** Public Retail character summary. Null if the key is missing, the character private or never logged in, or Blizzard is down. */
export async function getBlizzardCharacter(region: string, realm: string, name: string, locale = "fr_FR"): Promise<BlizzardCharacter | null> {
  "use cache: remote";
  const t = await token();
  if (!t) return null;
  try {
    const path = `profile/wow/character/${encodeURIComponent(realm)}/${encodeURIComponent(name.toLowerCase())}`;
    const res = await fetch(`https://${region}.api.blizzard.com/${path}?namespace=profile-${region}&locale=${locale}`, { headers: { Authorization: `Bearer ${t}` } });
    if (!res.ok) {
      cacheLife("minutes");
      return null;
    }
    type Named = { name?: string };
    const j = (await res.json()) as { name?: string; level?: number; character_class?: Named; race?: Named; active_spec?: Named; equipped_item_level?: number; faction?: Named; realm?: Named; guild?: Named; achievement_points?: number };
    cacheLife("hours");
    return {
      name: String(j.name ?? name),
      level: Number(j.level ?? 0),
      cls: String(j.character_class?.name ?? ""),
      race: String(j.race?.name ?? ""),
      spec: j.active_spec?.name ?? null,
      ilvl: typeof j.equipped_item_level === "number" ? j.equipped_item_level : null,
      faction: String(j.faction?.name ?? ""),
      realm: String(j.realm?.name ?? realm),
      guild: j.guild?.name ?? null,
      achievements: typeof j.achievement_points === "number" ? j.achievement_points : null,
    };
  } catch (e) {
    console.error(e);
    cacheLife("seconds");
    return null;
  }
}

export type ForeverCharacter = { name: string; surname: string; level: number; cls: string; race: string; faction: string; ruleset: string | null; guild: string | null; ilvl: number | null; items: { slot: string; name: string }[] };

/**
 * WoW Forever character: namespace profile-forever-{region}, path "name-surname" (the surname plays the part of the realm).
 * Undocumented by Blizzard and liable to change; characters show from level 10 and only after logging out. Null when missing or unreachable.
 */
export async function getForeverCharacter(region: string, name: string, surname: string, locale = "fr_FR"): Promise<ForeverCharacter | null> {
  "use cache: remote";
  const t = await token();
  if (!t) return null;
  const base = `https://${region}.api.blizzard.com/profile/wow/character/${encodeURIComponent(name.toLowerCase())}-${encodeURIComponent(surname.toLowerCase())}`;
  const q = `namespace=profile-forever-${region}&locale=${locale}`;
  const headers = { Authorization: `Bearer ${t}` };
  try {
    type Named = { name?: string };
    const res = await fetch(`${base}?${q}`, { headers });
    if (!res.ok) {
      cacheLife("minutes");
      return null;
    }
    const j = (await res.json()) as { name?: string; surname?: string; level?: number; character_class?: Named; race?: Named; faction?: Named; ruleset?: Named | string; guild?: Named; equipped_item_level?: number };
    const eq = await fetch(`${base}/equipment?${q}`, { headers })
      .then((r) => (r.ok ? (r.json() as Promise<{ equipped_items?: { slot?: Named; name?: string }[] }>) : null))
      .catch(() => null);
    cacheLife("hours");
    return {
      name: String(j.name ?? name),
      surname: String(j.surname ?? surname),
      level: Number(j.level ?? 0),
      cls: String(j.character_class?.name ?? ""),
      race: String(j.race?.name ?? ""),
      faction: String(j.faction?.name ?? ""),
      ruleset: typeof j.ruleset === "string" ? j.ruleset : (j.ruleset?.name ?? null),
      guild: j.guild?.name ?? null,
      ilvl: typeof j.equipped_item_level === "number" ? j.equipped_item_level : null,
      items: (eq?.equipped_items ?? []).flatMap((i) => (i.name ? [{ slot: i.slot?.name ?? "", name: i.name }] : [])),
    };
  } catch (e) {
    console.error(e);
    cacheLife("seconds");
    return null;
  }
}
