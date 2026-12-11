/**
 * The site's public address, for absolute links (sitemap, robots, link previews).
 * NEXT_PUBLIC_SITE_URL wins (set to https://onediff.app by the deploy workflow); locally, localhost.
 */
export function siteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL;
  if (explicit) return explicit.replace(/\/$/, "");
  return "http://localhost:3000";
}
