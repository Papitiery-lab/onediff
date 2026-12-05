import type { MetadataRoute } from "next";
import { siteUrl } from "@/core/site/url";

/**
 * Public pages that have no id in their address, in French (root) and English (/en).
 * Player and game pages are left out: there are too many, and search engines find them through links.
 */
export const SITEMAP_PATHS = [
  "",
  "/aoe4",
  "/aoe4/civilisations",
  "/aoe4/classements",
  "/aoe4/builds",
  "/aoe4/encyclopedie",
  "/aoe4/encyclopedie/civilisations",
  "/aoe4/outils",
  "/aoe4/outils/arbre",
  "/aoe4/outils/cartes",
  "/aoe4/outils/compositions",
  "/aoe4/outils/matchups",
  "/aoe4/outils/meilleures-parties",
  "/aoe4/outils/production",
  "/aoe4/outils/simulateur",
  "/aoe4/esport",
  "/aoe4/videos",
  "/esport",
  "/lol",
  "/lol/champions",
  "/lol/objets",
  "/lol/runes",
  "/lol/tier-list",
  "/lol/patchs",
  "/lol/esport",
  "/tft",
  "/wow",
  "/cs2",
  "/valorant",
  "/sc2",
  "/pokemon-champions",
  "/hots",
];

export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteUrl();
  return SITEMAP_PATHS.map((path) => ({
    url: `${base}${path || "/"}`,
    alternates: { languages: { fr: `${base}${path || "/"}`, en: `${base}/en${path}` } },
  }));
}
