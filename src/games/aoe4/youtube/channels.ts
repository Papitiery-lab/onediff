import type { Category } from "@/core/youtube/categories";

/**
 * AoE IV creators whose latest videos 1DIFF shows. Their public RSS feeds need no key.
 * Ids checked on 2026-12-05 from the channels' own pages.
 *
 * `keep` says which videos count as AoE IV:
 * - "all": the channel is only about AoE IV;
 * - "notOther": everything except titles naming another game (channels that also play DoW IV, SC2…);
 * - "aoe4": only titles naming AoE IV (channels covering the whole series).
 */
export interface Channel {
  id?: string;
  /** The @handle, when the channel id has not been read yet: it is looked up once from the channel page and checked against `name`. */
  handle?: string;
  name: string;
  /** Spoken language of the videos. */
  lang: "fr" | "en" | "es";
  keep: "all" | "notOther" | "aoe4";
  /** Category of videos whose title says nothing (an esports channel: competition). */
  category?: Category;
}

/**
 * Channels from Martin's watch list of 08/12 whose id was NOT read yet (cloud blocked from YouTube):
 * they carry a guessed @handle. The page "chaînes suivies" shows which ones were found in production.
 */
export const CHANNELS: Channel[] = [
  { id: "UCyzgM7IMV8AXN8suRSyNhiQ", name: "Valdy", lang: "en", keep: "notOther" },
  { id: "UCo4EukJcKyZL6oXoLfsWxfA", name: "Beastyqt", lang: "en", keep: "notOther" },
  { id: "UCwDsz-RDLgt-O5Pw2FucZHA", name: "Swaggy Professor", lang: "en", keep: "notOther" },
  { id: "UC0IMY7nkVsUimZDMAWWcDsg", name: "Aussie Drongo", lang: "en", keep: "notOther" },
  { id: "UCmvCrsrR153rGjyYr3tnwVQ", name: "Jeando Tutos", lang: "fr", keep: "notOther" },
  { id: "UCYk9AH19xF7dtzM9OY7obmA", name: "VortiX", lang: "es", keep: "notOther" },
  { id: "UCHheEmSTX_NaAHSq2uwmlMg", name: "Marinelord", lang: "fr", keep: "notOther" },
  { id: "UCBzfveDzrpCUcowXcqFhT-g", name: "Valdemar", lang: "en", keep: "notOther" },
  { id: "UC5t4uiC5T6sLI_nYMSH_6IQ", name: "Elyona", lang: "fr", keep: "notOther" },
  { id: "UCkQOO6_iQkPxqK2j4MBUznw", name: "DeMu", lang: "fr", keep: "notOther" },
  { id: "UCJYPsyIdAAKSmM0o7B16ZVQ", name: "Mao Mao", lang: "en", keep: "notOther" },
  { id: "UC08uPtQCLfw-BmH5BF4yXGA", name: "Corvinus", lang: "en", keep: "aoe4" },
  { id: "UCz3evO094jn96uz8aGAw53Q", name: "Jeando Gaming", lang: "fr", keep: "aoe4" },
  { id: "UCidjrp1fZd8TehYD2eYYPvg", name: "Age of Empires", lang: "en", keep: "aoe4" },
  // 08/12: the rest of Martin's list. Handles are guesses, checked against the channel name at runtime.
  // 23/12: the real EGC channel ("Elite Gaming Channel", @EGCTV_Official), id read on YouTube. The guessed @EGCTV was a gymnastics club.
  { id: "UCXqhz7YTCzJYm9j_doz60Nw", name: "EGC", lang: "en", keep: "notOther", category: "competition" },
  { handle: "AgeofNoob", name: "Age of Noob", lang: "en", keep: "notOther" },
  { id: "UCK-Nza0xGWLcU3ryXrpk5_A", name: "Farm Man Official", lang: "en", keep: "notOther" },
  { handle: "MisterF", name: "MisterF", lang: "fr", keep: "notOther" },
  { handle: "Anotand", name: "Anotand", lang: "fr", keep: "notOther" },
  { handle: "Wam01", name: "Wam01", lang: "fr", keep: "notOther" },
  { handle: "AgeofEmpiresFR", name: "Age of Empires France", lang: "fr", keep: "aoe4" },
  // 11/12: handles given by Martin, checked against the channel name once looked up.
  { handle: "Chuckfrancis-aoe", name: "Chuckfrancis", lang: "fr", keep: "notOther" },
  { handle: "RTS_Papercut", name: "RTS Papercut", lang: "en", keep: "aoe4" },
];

const AOE4 = /\b(aoe ?(4|iv)|age of empires (4|iv))\b/i;
const OTHER_GAME =
  /\b(dawn of war|dow ?(4|iv)|space marines?|marines|warhammer|ad ?mech|adeptus|orks?|orkos?|necron(e)?s?|eldars?|aeldari|tyranids?|tiránidos|starcraft|warcraft|w3c|wc3|sc ?2|aoe ?(2|ii|3|iii)|age of empires (2|ii|3|iii)|age of mythology|aom|stormgate|tempest rising|civilization|civ ?(6|7|vi|vii))\b/i;

/** Whether a video of this channel is about AoE IV, judged from its title. */
export function isAoe4Video(channel: Channel, title: string): boolean {
  if (channel.keep === "aoe4") return AOE4.test(title);
  if (channel.keep === "notOther") return AOE4.test(title) || !OTHER_GAME.test(title);
  return true;
}

/**
 * AoE IV's own words: a followed channel none of whose recent uploads uses one is not shown (a wrong id or handle).
 * The game's names, its civilizations that are no everyday word, and the vocabulary of its videos.
 */
export const AOE4_TOPIC =
  "\\b(?:aoe ?(?:4|iv)|aoe4\\w*|age of empires|abbasids?|abbassides?|ayyubids?|ayyoubides?|delhi|mongols?|malians?|maliens?|ottomans?|byzantin\\w*|\\brus\\b|\\bhre\\b|zhu xi|templars?|templiers?|lancaster|lancastre|sengoku|tughlaq|golden horde|horde d'or|macedonian|macédonien\\w*|jin dynasty|dynastie jin|vikings?|scots|écossais|jeanne d'arc|joan of arc|build order|bo ?[13579]|jeando|beastyqt|marinelord|vortix|puppypaw|lucifron|conqueror|conquérant|landmarks?|villagers?|villageois|feudal|féodal|civs?|civilizations?|tier ?list)\\b";
