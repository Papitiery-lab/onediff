import type { MetadataRoute } from "next";
import fr from "../../messages/fr.json";

/**
 * Makes 1DIFF installable as an app (phone home screen, Windows Start menu). The phone and
 * Windows store apps load this same site, so every deploy updates them too.
 * One manifest for the whole site: its texts are the French ones (the default locale).
 */
export default function manifest(): MetadataRoute.Manifest {
  // Read straight from the catalogue: next-intl's request helpers don't run in route handlers.
  const t = (key: keyof typeof fr.AppManifest) => fr.AppManifest[key];
  return {
    id: "/",
    name: "1DIFF",
    short_name: "1DIFF",
    description: t("description"),
    lang: "fr",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "any",
    // Night is the default 1DIFF look: the splash screen and title bar match it.
    background_color: "#120904",
    theme_color: "#120904",
    categories: ["games", "sports", "entertainment"],
    icons: [
      { src: "/app-icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/app-icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/app-icons/maskable-192.png", sizes: "192x192", type: "image/png", purpose: "maskable" },
      { src: "/app-icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    // Shown by the install dialog (Chrome, Edge, Android) and reused for the store listings.
    screenshots: [
      ...(["accueil", "historique", "encyclopedie", "esport"] as const).map((name) => ({
        src: `/app-screenshots/${name}-large.png`,
        sizes: "1366x768",
        type: "image/png",
        form_factor: "wide" as const,
      })),
      ...(["accueil", "historique"] as const).map((name) => ({
        src: `/app-screenshots/${name}-mobile.png`,
        sizes: "390x844",
        type: "image/png",
        form_factor: "narrow" as const,
      })),
    ],
    // Long press on the app icon: the AoE IV pages people open most.
    shortcuts: (
      [
        ["shortcutLastGame", "/aoe4/moi/parties"],
        ["shortcutLiveGame", "/aoe4/partie-en-cours"],
        ["shortcutProgress", "/aoe4/progression"],
        ["shortcutLadder", "/aoe4/ladder"],
        ["shortcutWatch", "/aoe4/regarder"],
      ] as const
    ).map(([key, url]) => ({ name: t(key), url, icons: [{ src: "/app-icons/icon-192.png", sizes: "192x192" }] })),
  };
}
