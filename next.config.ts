import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

// Reads src/i18n/request.ts (language of each page and its texts in messages/).
const withNextIntl = createNextIntlPlugin();

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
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
