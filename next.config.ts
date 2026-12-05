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
    // Official key art on the home page (Steam's CDN), resized and cached by Vercel.
    remotePatterns: [{ protocol: "https", hostname: "shared.akamai.steamstatic.com", pathname: "/store_item_assets/steam/apps/**" }],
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
