import type { MetadataRoute } from "next";
import { siteUrl } from "@/core/site/url";

/** Without this file /robots.txt fell into [locale] and answered an HTML page. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: ["/api/", "/connexion/", "/compte", "/en/compte"] },
      // Scrapers that bring no visitors but crawl every player page (each one costs a cache write on Vercel).
      {
        userAgent: [
          "GPTBot", "ChatGPT-User", "OAI-SearchBot", "CCBot", "ClaudeBot", "anthropic-ai", "Google-Extended", "Bytespider",
          "Amazonbot", "PetalBot", "Applebot-Extended", "meta-externalagent", "AhrefsBot", "SemrushBot", "MJ12bot", "DotBot",
          "DataForSeoBot", "BLEXBot", "Diffbot", "ImagesiftBot", "Omgilibot", "PerplexityBot",
        ],
        disallow: "/",
      },
    ],
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
