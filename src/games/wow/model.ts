/** WoW Retail characters: parsing of what a visitor types, and the Mythic+ goal. Pure, no network. */

export const WOW_REGIONS = ["eu", "us", "kr", "tw"] as const;
export type WowRegion = (typeof WOW_REGIONS)[number];
export const isRegion = (r: string): r is WowRegion => (WOW_REGIONS as readonly string[]).includes(r);

/** Martin's goal (06/12): 3 600 Mythic+ score. Overridable with ?objectif=. */
export const DEFAULT_GOAL = 3600;

export type CharacterRef = { region: WowRegion; realm: string; name: string };

/**
 * "algea-vivelune", "Algea Vivelune", "Algea-Vivelune", "Algea (Vivelune)" or a Blizzard armory address
 * (…/armory/character/algea-vivelune, …/character/eu/vivelune/algea): the character and its realm.
 * The realm slug keeps its hyphens ("hyjal", "les-sentinelles").
 */
export function parseCharacter(raw: string, region: WowRegion = "eu"): CharacterRef | null {
  let s = raw.trim();
  if (!s) return null;
  if (/^(https?:\/\/|www\.|murlok\.io|raider\.io|raiderio\.com|worldofwarcraft\.)/i.test(s)) {
    // murlok.io/character/eu/blackrock/smitedk/pvp, raider.io/characters/eu/blackrock/smitedk,
    // blizzard.com/…/character/eu/hyjal/algea or …/armory/character/algea-vivelune.
    const path = s.replace(/^[a-z]+:\/\//i, "").replace(/[?#].*$/, "");
    const full = path.match(/\/characters?\/([a-z]{2})\/([^/]+)\/([^/]+)/i);
    if (full && isRegion(full[1].toLowerCase())) return clean({ region: full[1].toLowerCase() as WowRegion, realm: full[2], name: full[3] });
    const one = path.match(/\/characters?\/([^/]+)/i);
    if (!one) return null;
    s = one[1];
  }
  const paren = s.match(/^(\S+)\s*\(([^)]+)\)$/);
  if (paren) return clean({ region, realm: paren[2], name: paren[1] });
  const parts = s.split(/[-\s]+/).filter(Boolean);
  // Name first, realm after: the realm may itself have several words ("Les Sentinelles").
  if (parts.length < 2) return null;
  return clean({ region, name: parts[0], realm: parts.slice(1).join("-") });
}

const decode = (v: string) => {
  try {
    return decodeURIComponent(v);
  } catch {
    return v;
  }
};

/** A realm's Blizzard slug: no accents, no apostrophes, hyphens for spaces ("Chants éternels" gives "chants-eternels"). */
export function realmSlug(realm: string): string {
  return decode(realm).normalize("NFD").replace(/\p{M}/gu, "").trim().toLowerCase().replace(/['’]/g, "").replace(/\s+/g, "-");
}

function clean(c: CharacterRef): CharacterRef | null {
  const name = decode(c.name).trim();
  const realm = realmSlug(c.realm);
  if (name.length < 2 || name.length > 24 || realm.length < 2) return null;
  return { region: c.region, realm, name };
}

/** An armory address of the WoW Forever version ("…/forever/eu/armory/character/algea-vivelune"). */
export const isForeverUrl = (raw: string) => /\/forever\//i.test(raw);

export const foreverPath = (c: CharacterRef) => `/wow/forever/${c.region}/${encodeURIComponent(c.name.toLowerCase())}-${encodeURIComponent(c.realm)}`;

export const characterPath = (c: CharacterRef) => `/wow/personnage/${c.region}/${encodeURIComponent(c.realm)}/${encodeURIComponent(c.name)}`;

/** Score still to earn, and the share of the goal reached (0 to 1). */
export function goalProgress(score: number, goal: number) {
  const g = goal > 0 ? goal : DEFAULT_GOAL;
  return { goal: g, missing: Math.max(0, Math.round(g - score)), share: Math.min(1, Math.max(0, score / g)), reached: score >= g };
}

/** The goal asked in the address, within a sane range. */
export function readGoal(v: string | string[] | undefined): number {
  const n = Number(Array.isArray(v) ? v[0] : v);
  return Number.isFinite(n) && n >= 500 && n <= 6000 ? Math.round(n) : DEFAULT_GOAL;
}
