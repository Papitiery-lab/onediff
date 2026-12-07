import type { CreatorChannel } from "@/core/youtube/channel-feed";

/**
 * Pokémon (VGC, Pokémon Champions) creators whose latest videos 1DIFF shows (public RSS feeds, no key).
 * Ids read on Martin's YouTube subscriptions page on 2026-12-07.
 */
export const POKEMON_CHANNELS: CreatorChannel[] = [
  { id: "UC9OZkS1Mhl5UvKSiPrYqsxg", name: "Wolfe Glick", lang: "en" },
  { id: "UCYoTO-akZCsiusTe4rBxfhA", name: "CybertronVGC", lang: "en" },
  { id: "UCV1aAmztXWk-uM-nw57hFLQ", name: "HARI", lang: "fr" },
  { id: "UCAEhlJXdFkR9V5Sqeu-vptg", name: "RedEmption", lang: "fr" },
  { handle: "hybradge", name: "Hybradge", lang: "fr" },
  { handle: "CTVGC", name: "CTVGC", lang: "en" },
  { handle: "JamesBaekVGC", name: "James Baek", lang: "en" },
  { handle: "AaronZhengVGC", name: "Aaron Zheng", lang: "en" },
  { id: "UCimuIKQp7_Wlk9lcoSgtaFA", name: "Play! Pokémon", lang: "en", only: "vgc|video game|champions" },
];
