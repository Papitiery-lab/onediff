import type { MetadataRoute } from "next";
import { siteUrl } from "@/core/site/url";

/** Without this file /robots.txt fell into [locale] and answered an HTML page. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        // Player, game and character pages are endless (one per account on the ladder): crawling them cost a page
        // render and cache writes each time, for pages nobody searches. The lists and guides stay open.
        disallow: [
          "/api/", "/connexion/", "/compte", "/en/compte", "/lol", "/en/lol", "/tft", "/en/tft",
          "/aoe4/joueurs/", "/en/aoe4/joueurs/", "/sc2/joueurs/", "/en/sc2/joueurs/", "/lol/joueurs/", "/en/lol/joueurs/",
          "/wow/personnage/", "/en/wow/personnage/", "/wow/forever/personnage/", "/en/wow/forever/personnage/",
          "/wow/guilde/", "/en/wow/guilde/", "/wow/forever/eu/", "/en/wow/forever/eu/", "/wow/forever/us/", "/en/wow/forever/us/", "/wow/guides/butin/objet/", "/en/wow/guides/butin/objet/",
          "/aoe4/recherche", "/en/aoe4/recherche",
        ],
      },
      // Scrapers that bring no visitors but crawl every player page (each one costs a cache write on Vercel).
      {
        userAgent: [
          "GPTBot", "ChatGPT-User", "OAI-SearchBot", "CCBot", "ClaudeBot", "anthropic-ai", "Google-Extended", "Bytespider",
          "Amazonbot", "PetalBot", "Applebot-Extended", "meta-externalagent", "AhrefsBot", "SemrushBot", "MJ12bot", "DotBot",
          "DataForSeoBot", "BLEXBot", "Diffbot", "ImagesiftBot", "Omgilibot", "PerplexityBot", "Perplexity-User",
          "meta-webindexer", "Claude-SearchBot", "Claude-User", "GoogleOther", "Google-CloudVertexBot", "cohere-ai", "Timpibot", "YouBot",
        ],
        disallow: "/",
      },
    ],
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
