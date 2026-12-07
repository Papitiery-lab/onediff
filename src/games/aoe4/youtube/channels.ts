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
  id: string;
  name: string;
  /** Spoken language of the videos. */
  lang: "fr" | "en" | "es";
  keep: "all" | "notOther" | "aoe4";
}

export const CHANNELS: Channel[] = [
  { id: "UCyzgM7IMV8AXN8suRSyNhiQ", name: "Valdy", lang: "en", keep: "notOther" },
  { id: "UCo4EukJcKyZL6oXoLfsWxfA", name: "Beastyqt", lang: "en", keep: "notOther" },
  { id: "UCwDsz-RDLgt-O5Pw2FucZHA", name: "Swaggy Professor", lang: "en", keep: "notOther" },
  { id: "UC0IMY7nkVsUimZDMAWWcDsg", name: "Aussie Drongo", lang: "en", keep: "notOther" },
  { id: "UCmvCrsrR153rGjyYr3tnwVQ", name: "Jeando Tutos", lang: "fr", keep: "notOther" },
  { id: "UCYk9AH19xF7dtzM9OY7obmA", name: "VortiX", lang: "es", keep: "notOther" },
  // Added 07/12 from Martin's YouTube subscriptions.
  { id: "UCHheEmSTX_NaAHSq2uwmlMg", name: "Marinelord", lang: "fr", keep: "notOther" },
  { id: "UCBzfveDzrpCUcowXcqFhT-g", name: "Valdemar", lang: "en", keep: "notOther" },
  { id: "UC5t4uiC5T6sLI_nYMSH_6IQ", name: "Elyona", lang: "fr", keep: "notOther" },
  { id: "UCkQOO6_iQkPxqK2j4MBUznw", name: "DeMu", lang: "fr", keep: "notOther" },
  { id: "UCJYPsyIdAAKSmM0o7B16ZVQ", name: "Mao Mao", lang: "en", keep: "notOther" },
  { id: "UC08uPtQCLfw-BmH5BF4yXGA", name: "Corvinus", lang: "en", keep: "aoe4" },
  { id: "UCz3evO094jn96uz8aGAw53Q", name: "Jeando Gaming", lang: "fr", keep: "aoe4" },
  { id: "UCidjrp1fZd8TehYD2eYYPvg", name: "Age of Empires", lang: "en", keep: "aoe4" },
];

const AOE4 = /\b(aoe ?(4|iv)|age of empires (4|iv))\b/i;
const OTHER_GAME =
  /\b(dawn of war|dow ?(4|iv)|space marines?|marines|warhammer|ad ?mech|adeptus|orks?|orkos?|necron(e)?s|eldars?|aeldari|tyranids?|tiránidos|starcraft|sc ?2|aoe ?(2|ii|3|iii)|age of empires (2|ii|3|iii)|age of mythology|aom|stormgate|tempest rising|civilization|civ ?(6|7|vi|vii))\b/i;

/** Whether a video of this channel is about AoE IV, judged from its title. */
export function isAoe4Video(channel: Channel, title: string): boolean {
  if (channel.keep === "aoe4") return AOE4.test(title);
  if (channel.keep === "notOther") return AOE4.test(title) || !OTHER_GAME.test(title);
  return true;
}
