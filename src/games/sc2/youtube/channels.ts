/**
 * StarCraft II creators whose latest videos 1DIFF shows. Their public RSS feeds need no key.
 * Ids read from YouTube's own search on 2026-12-07.
 */
export interface Sc2Channel {
  id: string;
  name: string;
  lang: "fr" | "en";
}

export const SC2_CHANNELS: Sc2Channel[] = [
  { id: "UCCRdB9rqzP2m7bPYb5drH_Q", name: "Harstem", lang: "en" },
  { id: "UCZNTsLA6t6bRoj-5QRmqt_w", name: "LowkoTV", lang: "en" },
  { id: "UCk3w4CQ_SlLH4V0-V6WjFZg", name: "WinterStarCraft", lang: "en" },
  { id: "UCZ2h0d4tP0R8klduwj-_bDQ", name: "StarCraft", lang: "en" },
  { id: "UCbvO71zGR3uv6k3-PLSYzdQ", name: "StarCraft FR", lang: "fr" },
  { id: "UCs7EjoBGFK8fEYV8R5JuV_Q", name: "Le meilleur de StarCraft II", lang: "fr" },
];
