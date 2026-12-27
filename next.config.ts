import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

// Reads src/i18n/request.ts (language of each page and its texts in messages/).
const withNextIntl = createNextIntlPlugin();

const CSP = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' https://static.cloudflareinsights.com",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  "connect-src 'self' https://cloudflareinsights.com",
  "frame-src https://www.youtube-nocookie.com https://www.youtube.com https://player.twitch.tv https://keystone.guru",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
].join("; ");

const nextConfig: NextConfig = {
  // No "X-Powered-By: Next.js" on every answer.
  poweredByHeader: false,
  // Self-hosting (Docker on a VPS): `next build` writes a self-contained server to .next/standalone (also fine on Vercel).
  output: "standalone",
  /* config options here */
  cacheComponents: true,
  // In-memory cache of "use cache" values (default 50 MB). A game summary weighs ~150 KB: keep the cache modest so it never
  // competes with the pages for the 2 GB heap (18/12: heap out of memory), but not so small that big entries are dropped and
  // rebuilt at every visit (22/12: /aoe4/builds).
  cacheMaxMemorySize: 48 * 1024 * 1024,
  // Vercel bills every write to the shared cache ("Runtime Cache Writes": $25 in 4 days on 08/12), and the built-in
  // profiles rewrote each entry every minute (minutes) or hour (hours). Same names, calmer rhythm: a value
  // is rewritten at most every 10 min / 6 h / 3 days. Anything that must stay live sets its own cacheLife({...}).
  cacheLife: {
    seconds: { stale: 30, revalidate: 60, expire: 300 },
    minutes: { stale: 300, revalidate: 600, expire: 6 * 3600 },
    hours: { stale: 600, revalidate: 6 * 3600, expire: 3 * 86400 },
    days: { stale: 3600, revalidate: 3 * 86400, expire: 14 * 86400 },
  },
  // Unknown addresses get app/global-not-found.tsx (the root layout sits under [locale]).
  experimental: { globalNotFound: true },
  partialPrefetching: true,
  images: {
    // Official key art on the home page (Steam, Blizzard, Riot and Pokémon sites), resized and cached by Vercel.
    remotePatterns: [
      { protocol: "https", hostname: "shared.akamai.steamstatic.com", pathname: "/store_item_assets/steam/apps/**" },
      { protocol: "https", hostname: "blz-contentstack-images.akamaized.net", pathname: "/v3/assets/**" },
      { protocol: "https", hostname: "cmsassets.rgpub.io", pathname: "/sanity/images/**" },
      { protocol: "https", hostname: "champions.pokemon.com", pathname: "/images/**" },
    ],
  },
  // The old Vercel address sends visitors and search engines to onediff.app, so Google indexes one site only.
  // Sign-in callbacks and the API stay reachable there for logins already under way.
  async redirects() {
    return [
      // The PvP builds moved under the PvP meta page (query kept).
      { source: "/wow/pvp/builds", destination: "/wow/pvp", permanent: true },
      { source: "/en/wow/pvp/builds", destination: "/en/wow/pvp", permanent: true },
      // The Dofus gear tool was first published as /dofus/solveur.
      { source: "/dofus/solveur", destination: "/dofus/la-forge", permanent: true },
      { source: "/en/dofus/solveur", destination: "/en/dofus/la-forge", permanent: true },
      // The planner and La Forge became one screen (query kept: shared builds still open).
      { source: "/dofus/constructeur", destination: "/dofus/la-forge", permanent: true },
      { source: "/en/dofus/constructeur", destination: "/en/dofus/la-forge", permanent: true },
      // CS2 and Valorant "coming soon" pages removed (Martin, 23/12): back to the site home.
      { source: "/cs2/:path*", destination: "/", permanent: true },
      { source: "/valorant/:path*", destination: "/", permanent: true },
      { source: "/en/cs2/:path*", destination: "/en", permanent: true },
      { source: "/en/valorant/:path*", destination: "/en", permanent: true },
      {
        source: "/:path((?!api/|connexion/).*)",
        has: [{ type: "host", value: "replay-lab-phi.vercel.app" }],
        destination: "https://onediff.app/:path",
        permanent: true,
      },
    ];
  },
  // The service worker must never be cached, or the installed apps would miss updates.
  async headers() {
    return [
      {
        // Basic hardening on every page. The CSP is Report-Only on purpose: it blocks nothing, the browser console
        // lists what a strict policy would block. The theme script and JSON-LD are inline, so scripts keep 'unsafe-inline' for now.
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Content-Security-Policy-Report-Only", value: CSP },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
        ],
      },
      {
        source: "/sw.js",
        headers: [
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Content-Security-Policy", value: "default-src 'self'; script-src 'self'" },
        ],
      },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default withNextIntl(nextConfig);
