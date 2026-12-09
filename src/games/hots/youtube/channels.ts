import type { CreatorChannel } from "@/core/youtube/channel-feed";

/**
 * Heroes of the Storm creators (Martin's list of 2026-12-08). No id was read yet (the cloud can't reach YouTube):
 * handles are guesses, looked up once in production and checked against the channel's name.
 */
export const HOTS_CHANNELS: CreatorChannel[] = [
  { id: "UChC7zO4y0QPXax65t1W41lQ", name: "Khaldor", lang: "en", skip: "diablo|overwatch|wow\\b" },
  { id: "UC_2BkWS8nNCtp2NfpOuCFzw", name: "HeroesHearth", expect: "heroeshearth", lang: "en", category: "competition" },
  { handle: "FanHOTS", name: "FanHOTS", lang: "en" },
  { handle: "NotParadox", name: "NotParadox", lang: "en" },
  { id: "UClKk4cZ1e-nq9nUF_jMxIwg", name: "Mochrie", lang: "en" },
  { id: "UCCF6pCTGMKdo9r_kFQS-H3Q", name: "Grubby", lang: "en", only: "heroes of the storm|hots" },
  { handle: "Malganyr", name: "Malganyr", lang: "fr" },
];
