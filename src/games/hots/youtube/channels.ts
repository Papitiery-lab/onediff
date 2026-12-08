import type { CreatorChannel } from "@/core/youtube/channel-feed";

/**
 * Heroes of the Storm creators (Martin's list of 2026-12-08). No id was read yet (the cloud can't reach YouTube):
 * handles are guesses, looked up once in production and checked against the channel's name.
 */
export const HOTS_CHANNELS: CreatorChannel[] = [
  { handle: "Khaldor", name: "Khaldor", lang: "en", skip: "diablo|overwatch|wow\\b" },
  { handle: "HeroesHearth", name: "HeroesHearth", lang: "en", category: "competition" },
  { handle: "FanHOTS", name: "FanHOTS", lang: "en" },
  { handle: "NotParadox", name: "NotParadox", lang: "en" },
  { handle: "Mochrie", name: "Mochrie", lang: "en" },
  { handle: "Grubby", name: "Grubby", lang: "en", only: "heroes of the storm|hots" },
  { handle: "Malganyr", name: "Malganyr", lang: "fr" },
];
