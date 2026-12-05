import type { MetadataRoute } from "next";
import { siteUrl } from "@/core/site/url";

/** Without this file /robots.txt fell into [locale] and answered an HTML page. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/connexion/", "/compte", "/en/compte"] },
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
