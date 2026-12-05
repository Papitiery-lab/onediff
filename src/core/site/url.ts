/**
 * The site's public address, for absolute links (sitemap, robots, link previews).
 * NEXT_PUBLIC_SITE_URL wins; on Vercel, the production domain (it follows the primary domain,
 * so it becomes onediff.app once that domain is linked); locally, localhost.
 */
export function siteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL;
  if (explicit) return explicit.replace(/\/$/, "");
  const prod = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (prod) return `https://${prod}`;
  return "http://localhost:3000";
}
