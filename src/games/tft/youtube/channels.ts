import type { CreatorChannel } from "@/core/youtube/channel-feed";

/**
 * TFT creators whose latest videos 1DIFF shows (public RSS feeds, no key). The first ids were checked on
 * 2026-12-07 from YouTube itself; the ones with only a `handle` come from Martin's list of 2026-12-08 (cloud blocked
 * from YouTube): the handle is a guess, looked up once in production and checked against the channel's name.
 * `only` (TFT_ONLY): the channel also covers other games, so only titles about TFT are kept.
 */
const TFT_ONLY = "\\b(tft|set ?\\d{2}|teamfight|augments?|compos?|ladder|master|challenger|patch ?\\d{2})\\b";

export const TFT_CHANNELS: CreatorChannel[] = [
  { id: "UC-3NIY2UVmlnF972aPrKKTA", name: "Torlk", lang: "fr" },
  { id: "UC-CYzayI_3cyVPHYG3O_LUQ", name: "Shaunz", lang: "fr" },
  { id: "UCNJ5Qa5vA93hTR0ELtSBhAA", name: "Khomanov", lang: "fr" },
  { id: "UCPVM9AQNSfaBxZffCIKeXFw", name: "Opesanec", lang: "fr" },
  { id: "UCdhSQcWU_ih8LbssoxCvFFQ", name: "Un33D", lang: "fr", only: TFT_ONLY },
  { id: "UClQd49nuN0RyD6Dgr0LF2dQ", name: "Fresh.LoL", lang: "fr", only: TFT_ONLY },
  { id: "UCq8kK4R13At1-volSvpV9uQ", name: "merci_raph", lang: "fr", only: TFT_ONLY },
  { id: "UCz89hBiXXcVkCv7Nwjwg_uQ", name: "Breakflip", lang: "fr", only: TFT_ONLY },
  { id: "UCpdmH0EPVKzkJjGIKnuzrxA", name: "BunnyMuffins", lang: "en" },
  { id: "UC4jVuh2s4QaJOPplU89Z0CA", name: "ExTIRIA", lang: "en" },
  { id: "UCVazGVxQ-VbtjqMXy7RII9Q", name: "Upsetmax", lang: "en" },
  { id: "UCTmti_lbKUCrQpYkCHJzM7Q", name: "JakeskiTFT", lang: "en" },
  { id: "UC0Xtglk1ajFQR_AqBTJRvcg", name: "Tactician's Institute", lang: "en" },
  // 08/12, English.
  { id: "UCnaDfqiHpTpmxlyy0Z5V9Pw", name: "Frodan", lang: "en", only: TFT_ONLY },
  { id: "UC-hfguFmPqh81ZfFuIq0X1A", name: "Mortdog", expect: "mortdog", lang: "en" },
  { handle: "Dishsoap", name: "Dishsoap", lang: "en" },
  { id: "UCJRO-xhhWHa5UZMrz4NO3Lw", name: "Soju", lang: "en", only: TFT_ONLY },
  { handle: "Milk", name: "Milk", lang: "en", only: TFT_ONLY },
  { handle: "Wasianiverson", name: "Wasianiverson", lang: "en" },
  { handle: "Subzeroark", name: "Subzeroark", lang: "en" },
  { handle: "KeaneTFT", name: "Keane", lang: "en", expect: "keane" },
  { handle: "shurkou", name: "shurkou", lang: "en" },
  { id: "UCSSC6hUf_C51zFeH54Qx57Q", name: "TFT Academy", lang: "en" },
  { id: "UCiVO_mThS9B3tNc_kzpn-3g", name: "Teamfight Tactics (PlayTFT)", expect: "teamfighttactics", lang: "en", category: "competition" },
  // 08/12, French.
  { id: "UCs_K1beyX6jXfY1yQSQm6Nw", name: "Voltariux", lang: "fr", only: TFT_ONLY },
  { handle: "PommeDeTFTerre", name: "PommeDeTFTerre", lang: "fr" },
  { handle: "L3sCoco", name: "L3s Coco", lang: "fr", only: TFT_ONLY },
];
