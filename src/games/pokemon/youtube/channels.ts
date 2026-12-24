import type { CreatorChannel } from "@/core/youtube/channel-feed";

/**
 * Pokémon (VGC, Pokémon Champions) creators whose latest videos 1DIFF shows (public RSS feeds, no key).
 * Ids read on Martin's YouTube subscriptions page on 2026-12-07; the ones with only a `handle` come from Martin's
 * list of 2026-12-08 (cloud blocked from YouTube): the handle is a guess, looked up once in production and checked
 * against the channel's name. The format of each video (Duo, Solo, VGC) is read from its title: see format.ts.
 */
const RAW: CreatorChannel[] = [
  { id: "UC9OZkS1Mhl5UvKSiPrYqsxg", name: "Wolfe Glick (WolfeyVGC)", expect: "wolfe", lang: "en" },
  { id: "UCYoTO-akZCsiusTe4rBxfhA", name: "CybertronVGC", lang: "en" },
  { id: "UCV1aAmztXWk-uM-nw57hFLQ", name: "HARI", lang: "fr" },
  { id: "UCAEhlJXdFkR9V5Sqeu-vptg", name: "RedEmption", lang: "fr" },
  // @CTVGC and @AaronZhengVGC do not exist (404 in production); Aaron Zheng is CybertronVGC, already above.
  { handle: "JamesWBaek", name: "James Baek", lang: "en" },
  { id: "UCimuIKQp7_Wlk9lcoSgtaFA", name: "Play! Pokémon", lang: "en", only: "vgc|video game|champions", category: "competition" },
  // 08/12, English.
  { handle: "GonkasVGC", name: "GonkasVGC", lang: "en" },
  { handle: "MoxieBoosted", name: "Moxie Boosted", lang: "en" },
  { handle: "PokeaimMD", name: "PokeaimMD", lang: "en" },
  { id: "UCMyC6VJYSJ7MpEKdQY9zHJA", name: "VGC Reflections", lang: "en" },
  { handle: "iStarlyTV", name: "iStarlyTV", lang: "en" },
  { handle: "SplashPlate", name: "SplashPlate", lang: "en" },
  // 24/12, Martin: added from the link youtube.com/@unironicpanda-vgc (cloud blocked from YouTube: the id is read once in
  // production and the channel is left out if its name does not contain "unironicpanda").
  { handle: "unironicpanda-vgc", name: "UnironicPanda VGC", lang: "en", expect: "unironicpanda" },
  // 08/12, French.
  { id: "UCO35rCYrO_3t6f4tEU83WKg", name: "Fildrong", lang: "fr" },
  { handle: "Ezaens", name: "Ezaens", lang: "fr" },
  { handle: "ColonnesLances", name: "Colonnes Lances", lang: "fr", expect: "colonneslances" },
  { handle: "MaitreArmand", name: "Maître Armand", lang: "fr", expect: "maitrearmand" },
  { handle: "CoupCritique", name: "Coup Critique", lang: "fr" },
];

/**
 * 10/12, Martin: only competitive Pokémon Champions in doubles (VGC). A title must speak of VGC, Champions, doubles,
 * a regulation, worlds, a tournament, a ladder climb or a team; titles about singles, other games or fan content
 * (drawings, nuzlockes, shinies, cards, lore) are dropped, whatever the channel posts.
 */
export const COMPETITIVE = "\\b(?:vgc|champions|doubles?|duo|regulation|r[ée]glementation|reg(?:ulation)? ?[a-z]|worlds|regionals?|internationals?|ladder|tournament|tournoi|team ?(?:report|building)?|top ?(?:cut|\\d+)|rental|code de location|[ée]quipe|bring|lead|meta|play! ?pok[ée]mon|ranked|ranked battles?|masters?|mondial|comp[ée]titi[fv]e?)\\b";
export const NOT_COMPETITIVE = "\\b(?:singles?|solo|1v1|ou|ubers?|smogon|nuzlocke|shiny|shinies|living dex|draw(?:ing|n)?|dessin[ée]?|151|tcg|cards?|cartes?|booster|opening|unboxing|plush|anime|lore|theory|th[ée]orie|history|histoire|speedrun|let'?s play|league of legends|lol|valorant|tft|wow|minecraft|zelda|scarlet|violet|sword|shield|legends|go)\\b";

/** Pokémon's own words: a followed channel none of whose recent uploads uses one is not shown (a wrong id or handle). */
export const POKEMON_TOPIC = "pok[eé]mon|\\bvgc\\b|pokeball|pok[eé] ball|\\bmega\\b|méga|\\bregulation\\b|\\breg ?[a-z]\\b|distorsion|trick room";

export const POKEMON_CHANNELS: CreatorChannel[] = RAW.map((c) => ({
  ...c,
  topic: POKEMON_TOPIC,
  only: c.only ? `(?=.*(?:${c.only}))(?=.*(?:${COMPETITIVE}))` : COMPETITIVE,
  skip: c.skip ? `${c.skip}|${NOT_COMPETITIVE}` : NOT_COMPETITIVE,
}));
