import type { MetadataRoute } from "next";
import { siteUrl } from "@/core/site/url";
import { proProfileIds } from "@/esport/pro-paths";

/** Without this file /robots.txt fell into [locale] and answered an HTML page. */
export default async function robots(): Promise<MetadataRoute.Robots> {
  // The pros' own profile pages (and only those) are open: "$" stops the allow at the profile itself, not its games.
  const pros = (await proProfileIds()).flatMap((id) => [`/aoe4/joueurs/${id}$`, `/en/aoe4/joueurs/${id}$`]);
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", ...pros],
        // Player, game and character pages are endless (one per account on the ladder): crawling them cost a page
        // render and cache writes each time, for pages nobody searches. The lists and guides stay open.
        disallow: [
          "/api/", "/connexion/", "/compte", "/en/compte", "/lol", "/en/lol", "/tft", "/en/tft", "/dofus", "/en/dofus", "/d/", "/en/d/",
          "/aoe4/joueurs/", "/en/aoe4/joueurs/", "/sc2/joueurs/", "/en/sc2/joueurs/", "/lol/joueurs/", "/en/lol/joueurs/",
          "/wow/personnage/", "/en/wow/personnage/", "/wow/forever/personnage/", "/en/wow/forever/personnage/",
          "/wow/guilde/", "/en/wow/guilde/", "/wow/forever/eu/", "/en/wow/forever/eu/", "/wow/forever/us/", "/en/wow/forever/us/", "/wow/guides/butin/objet/", "/en/wow/guides/butin/objet/",
          "/aoe4/recherche", "/en/aoe4/recherche", "/wow/forever/hotel-des-ventes", "/en/wow/forever/hotel-des-ventes",
          // Filter variants of the builds list (one URL per civ, style and author): 5 000 of them in 30 minutes on 22/12.
          "/aoe4/builds?", "/en/aoe4/builds?", "/pokemon-champions/equipes?", "/en/pokemon-champions/equipes?",
          // One URL per combination of civilizations, units or maps: endless, and each one is computed (29/12 flood).
          "/aoe4/outils/compositions?", "/en/aoe4/outils/compositions?", "/aoe4/outils/matchups?", "/en/aoe4/outils/matchups?",
          "/aoe4/outils/simulateur?", "/en/aoe4/outils/simulateur?", "/aoe4/outils/production?", "/en/aoe4/outils/production?",
        ],
      },
      // Training scrapers and bots that crawl every player page. The search bots that send visitors (OAI-SearchBot, PerplexityBot,
      // Claude-SearchBot) are allowed (audit 14/12).
      {
        userAgent: [
          "GPTBot", "ChatGPT-User", "CCBot", "ClaudeBot", "anthropic-ai", "Google-Extended", "Bytespider",
          "Amazonbot", "PetalBot", "Applebot-Extended", "meta-externalagent", "AhrefsBot", "SemrushBot", "MJ12bot", "DotBot",
          "DataForSeoBot", "BLEXBot", "Diffbot", "ImagesiftBot", "Omgilibot", "Perplexity-User",
          "meta-webindexer", "Claude-User", "GoogleOther", "Google-CloudVertexBot", "cohere-ai", "Timpibot", "YouBot",
        ],
        disallow: "/",
      },
    ],
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
