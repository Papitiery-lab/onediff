import type { CreatorChannel } from "@/core/youtube/channel-feed";

/**
 * Pokémon (VGC, Pokémon Champions) creators whose latest videos 1DIFF shows (public RSS feeds, no key).
 * Ids read on Martin's YouTube subscriptions page on 2026-12-07; the ones with only a `handle` come from Martin's
 * list of 2026-12-08 (cloud blocked from YouTube): the handle is a guess, looked up once in production and checked
 * against the channel's name. The format of each video (Duo, Solo, VGC) is read from its title: see format.ts.
 */
export const POKEMON_CHANNELS: CreatorChannel[] = [
  { id: "UC9OZkS1Mhl5UvKSiPrYqsxg", name: "Wolfe Glick", lang: "en" },
  { id: "UCYoTO-akZCsiusTe4rBxfhA", name: "CybertronVGC", lang: "en" },
  { id: "UCV1aAmztXWk-uM-nw57hFLQ", name: "HARI", lang: "fr" },
  { id: "UCAEhlJXdFkR9V5Sqeu-vptg", name: "RedEmption", lang: "fr" },
  { handle: "hybradge", name: "Hybradge", lang: "fr" },
  // @CTVGC and @AaronZhengVGC do not exist (404 in production); Aaron Zheng is CybertronVGC, already above.
  { handle: "JamesWBaek", name: "James Baek", lang: "en" },
  { id: "UCimuIKQp7_Wlk9lcoSgtaFA", name: "Play! Pokémon", lang: "en", only: "vgc|video game|champions", category: "competition" },
  // 08/12, English.
  { handle: "WolfeyVGC", name: "WolfeyVGC", lang: "en" },
  { handle: "GonkasVGC", name: "GonkasVGC", lang: "en" },
  { handle: "MoxieBoosted", name: "Moxie Boosted", lang: "en" },
  { handle: "PokeaimMD", name: "PokeaimMD", lang: "en" },
  { handle: "NeilVGC", name: "NeilVGC", lang: "en" },
  { handle: "VGCReflections", name: "VGC Reflections", lang: "en" },
  { handle: "iStarlyTV", name: "iStarlyTV", lang: "en" },
  { handle: "SplashPlate", name: "SplashPlate", lang: "en" },
  // 08/12, French.
  { handle: "Fildrong", name: "Fildrong", lang: "fr" },
  { handle: "Ezaens", name: "Ezaens", lang: "fr" },
  { handle: "ColonnesLances", name: "Colonnes Lances", lang: "fr", expect: "colonneslances" },
  { handle: "MaitreArmand", name: "Maître Armand", lang: "fr", expect: "maitrearmand" },
  { handle: "CoupCritique", name: "Coup Critique", lang: "fr" },
];
