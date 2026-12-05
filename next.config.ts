import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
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

export default nextConfig;
