import { cacheLife } from "next/cache";
import { isMembersPath } from "@/core/site/invite-gate";
import type { MetadataRoute } from "next";
import { siteUrl } from "@/core/site/url";
import { OPEN, pausedGameAt } from "@/core/site/features";
import { CIV_GUIDE } from "@/games/aoe4/data/civ-guide";
import { HEROES } from "@/games/hots/model";
import { KINDS } from "@/games/aoe4/data/catalog";
import { proProfileIds } from "@/esport/pro-paths";
import { publicProfileIds } from "@/core/account/store";
import { getDb } from "@/core/db";
import { ALL_ENTRIES, entryHref } from "@/games/dow4/codex";

/**
 * Public pages that have no id in their address, in French (root) and English (/en).
 * Player and game pages are left out: there are too many, and search engines find them through links.
 */
export const SITEMAP_PATHS = [
  "",
  "/aoe4",
  "/aoe4/civilisations",
  "/aoe4/classements",
  "/aoe4/timings",
  "/aoe4/ladder",
  "/aoe4/builds",
  "/aoe4/patchs",
  "/aoe4/encyclopedie",
  "/aoe4/encyclopedie/conseils",
  "/aoe4/apprendre",
  "/aoe4/outils",
  "/aoe4/outils/arbre",
  "/aoe4/outils/cartes",
  "/aoe4/outils/compositions",
  "/aoe4/outils/matchups",
  "/aoe4/outils/meilleures-parties",
  "/aoe4/outils/production",
  "/aoe4/outils/raccourcis",
  "/aoe4/outils/quiz",
  "/aoe4/outils/draft",
  "/aoe4/outils/tournoi",
  "/aoe4/outils/quelle-civ",
  "/aoe4/parcours",
  "/aoe4/outils/simulateur",
  "/aoe4/esport",
  "/pronostics",
  "/aoe4/videos",
  "/aoe4/regarder",
  "/notes-de-version",
  "/lol",
  "/lol/champions",
  "/lol/objets",
  "/lol/runes",
  "/lol/tier-list",
  "/lol/patchs",
  "/lol/esport",
  "/sc2/classements",
  "/sc2/esport",
  "/sc2/encyclopedie",
  "/sc2/joueurs",
  "/tft",
  "/tft/champions",
  "/tft/traits",
  "/tft/objets",
  "/tft/augments",
  "/tft/equipes",
  "/tft/simulateur",
  "/tft/esport",
  "/tft/videos",
  "/tft/meta",
  "/tft/joueurs",
  "/wow",
  "/wow/mythique-plus",
  "/wow/mythique-plus/tier-list",
  "/wow/mythique-plus/builds",
  "/wow/guides",
  "/wow/guides/pvp",
  "/wow/guides/butin",
  "/wow/talents",
  "/wow/conseils",
  "/wow/conseils/pvp",
  "/wow/forever/conseils",
  ...(OPEN.wowForeverRaidParses ? ["/wow/forever/meta/raid", "/wow/forever/meta/tier-list"] : []),
  "/wow/forever/guides/niveau",
  "/wow/forever/guides/donjons",
  "/wow/forever/guides/equipement",
  "/wow/forever/guides/boss",
  "/wow/forever/guides/or-metiers",
  "/wow/pvp/tier-list",
  "/wow/guides/builds",
  "/wow/patchs",
  "/wow/forever/patchs",
  "/wow/esport",
  "/wow/personnage",
  "/wow/guilde",
  "/wow/pvp",
  "/wow/routes",
  "/wow/forever",
  "/wow",
  "/wow/videos",
  "/sc2",
  "/pokemon-champions",
  "/pokemon-champions/pokemon",
  "/pokemon-champions/attaques",
  "/pokemon-champions/objets",
  "/pokemon-champions/equipes",
  "/pokemon-champions/styles",
  "/pokemon-champions/meta",
  "/pokemon-champions/tier-list",
  "/pokemon-champions/constructeur",
  "/pokemon-champions/simulateur",
  "/pokemon-champions/vitesses",
  "/pokemon-champions/esport",
  "/pokemon-champions/videos",
  "/pokemon-champions/joueur",
  "/hots",
  "/hots/heros",
  "/hots/cartes",
  "/hots/esport",
  "/hots/videos",
  "/dow4",
  "/dow4/encyclopedie",
  "/dow4/tier-lists",
  "/dow4/guides",
  "/dow4/videos",
];

/**
 * Encyclopedia pages known without a request: the lists by kind and one guide per civilization.
 * Unit, building and technology sheets are reached from those lists.
 */
export const ENCYCLOPEDIA_PATHS = [
  ...Object.keys(KINDS).map((kind) => `/aoe4/encyclopedie/${kind}`),
  ...Object.keys(CIV_GUIDE).map((civ) => `/aoe4/encyclopedie/civilisations/${civ}`),
  ...HEROES.map((h) => `/hots/heros/${h.slug}`),
  ...ALL_ENTRIES.map(entryHref),
];

/** Pages showing "Bientôt" (see src/core/site/features.ts) stay out of the sitemap until their switch is on. */
const waiting = (): [string, boolean][] => [
  ["/tft/meta", OPEN.tft],
  ["/tft/joueurs", OPEN.tftPlayers],
  ["/wow/guides/builds", OPEN.warcraftlogs],
  ["/wow/guides/butin", OPEN.blizzard],
  ["/wow/guides/pvp", OPEN.blizzard],
  ["/wow/pvp", OPEN.blizzard],
  ["/wow/pvp/tier-list", OPEN.blizzard],
];
// LoL and TFT need a sign-in (see isMembersPath): never listed for search engines.
const isOpen = (path: string) => !isMembersPath(path) && !pausedGameAt(path) && waiting().every(([p, open]) => p !== path || open);

// Date of this build: pages change with each deploy, so crawlers know when to come back (audit 14/12).
const BUILT = new Date();

/** Profiles their owner made public; read again every hour, so a new one reaches search engines without a deploy. */
async function openProfiles(): Promise<number[]> {
  "use cache";
  cacheLife("hours");
  const db = await getDb().catch(() => null);
  return db ? publicProfileIds(db, "aoe4").catch(() => []) : [];
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  // Pros and the players who made their profile public (Martin, 15/12), each listed once.
  const pros = [...new Set([...(await proProfileIds()), ...(await openProfiles().catch(() => [] as number[]))])].map((id) => `/aoe4/joueurs/${id}`);
  return [...SITEMAP_PATHS, ...ENCYCLOPEDIA_PATHS, ...pros].filter(isOpen).map((path) => ({
    url: `${base}${path || "/"}`,
    lastModified: BUILT,
    alternates: { languages: { fr: `${base}${path || "/"}`, en: `${base}/en${path}` } },
  }));
}
