import { defineRouting } from "next-intl/routing";

/**
 * Languages of 1DIFF. French stays at the root (/aoe4), English lives under /en (/en/aoe4).
 * The visitor's choice is kept in the NEXT_LOCALE cookie (set by the proxy and the flag in the header).
 */
export const routing = defineRouting({
  locales: ["fr", "en"],
  defaultLocale: "fr",
  localePrefix: "as-needed",
  localeCookie: { maxAge: 60 * 60 * 24 * 365 },
});

export type Locale = (typeof routing.locales)[number];
