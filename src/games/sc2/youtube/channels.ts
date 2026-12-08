import type { CreatorChannel } from "@/core/youtube/channel-feed";

/**
 * StarCraft II creators whose latest videos 1DIFF shows. Their public RSS feeds need no key.
 * Ids read from YouTube's own search on 2026-12-07. The ones with only a `handle` come from Martin's list of
 * 2026-12-08: the cloud can't reach YouTube, so the handle is a guess, looked up once in production and checked
 * against the channel's name (a wrong guess leaves the channel out, never shows someone else's videos).
 */
export const SC2_CHANNELS: CreatorChannel[] = [
  { id: "UCCRdB9rqzP2m7bPYb5drH_Q", name: "Harstem", lang: "en" },
  { id: "UCZNTsLA6t6bRoj-5QRmqt_w", name: "LowkoTV", lang: "en" },
  { id: "UCk3w4CQ_SlLH4V0-V6WjFZg", name: "WinterStarCraft", lang: "en" },
  { id: "UCZ2h0d4tP0R8klduwj-_bDQ", name: "StarCraft", lang: "en", category: "competition" },
  { id: "UCbvO71zGR3uv6k3-PLSYzdQ", name: "StarCraft FR", lang: "fr" },
  { id: "UCs7EjoBGFK8fEYV8R5JuV_Q", name: "Le meilleur de StarCraft II", lang: "fr" },
  { handle: "PiGStarcraft", name: "PiG", lang: "en" },
  { handle: "WardiTV", name: "WardiTV", lang: "en", category: "competition" },
  { handle: "ESLStarCraft", name: "ESL StarCraft", lang: "en", category: "competition" },
  { handle: "uThermal", name: "uThermal", lang: "en" },
  { handle: "Lambo", name: "Lambo", lang: "en" },
  { handle: "NeuroSC2", name: "Neuro", lang: "en" },
  { handle: "GSL", name: "GSL", lang: "en", category: "competition" },
  { handle: "Anoss", name: "Anoss", lang: "fr" },
  { handle: "ToDSC2", name: "ToD", lang: "fr" },
  { handle: "FunKaSC2", name: "FunKa", lang: "fr" },
  { handle: "KokaSC2", name: "Koka", lang: "fr" },
  { handle: "OgamingTV", name: "OgamingTV", lang: "fr", only: "starcraft|sc2" },
];
