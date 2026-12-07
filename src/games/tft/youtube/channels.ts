/**
 * TFT creators whose latest videos 1DIFF shows (public RSS feeds, no key). Channel ids and feeds checked
 * on 2026-12-07 from YouTube itself. French channels first: many of the best TFT guides are French.
 * `onlyTft`: the channel also covers other games, so only titles about TFT are kept.
 */
export interface TftChannel {
  id: string;
  name: string;
  lang: "fr" | "en";
  onlyTft?: boolean;
}

export const TFT_CHANNELS: TftChannel[] = [
  { id: "UC-3NIY2UVmlnF972aPrKKTA", name: "Torlk", lang: "fr" },
  { id: "UC-CYzayI_3cyVPHYG3O_LUQ", name: "Shaunz", lang: "fr" },
  { id: "UCNJ5Qa5vA93hTR0ELtSBhAA", name: "Khomanov", lang: "fr" },
  { id: "UCPVM9AQNSfaBxZffCIKeXFw", name: "Opesanec", lang: "fr" },
  { id: "UCdhSQcWU_ih8LbssoxCvFFQ", name: "Un33D", lang: "fr", onlyTft: true },
  { id: "UClQd49nuN0RyD6Dgr0LF2dQ", name: "Fresh.LoL", lang: "fr", onlyTft: true },
  { id: "UCq8kK4R13At1-volSvpV9uQ", name: "merci_raph", lang: "fr", onlyTft: true },
  { id: "UCz89hBiXXcVkCv7Nwjwg_uQ", name: "Breakflip", lang: "fr", onlyTft: true },
  { id: "UCpdmH0EPVKzkJjGIKnuzrxA", name: "BunnyMuffins", lang: "en" },
  { id: "UC4jVuh2s4QaJOPplU89Z0CA", name: "ExTIRIA", lang: "en" },
  { id: "UCVazGVxQ-VbtjqMXy7RII9Q", name: "Upsetmax", lang: "en" },
  { id: "UCTmti_lbKUCrQpYkCHJzM7Q", name: "JakeskiTFT", lang: "en" },
  { id: "UC0Xtglk1ajFQR_AqBTJRvcg", name: "Tactician's Institute", lang: "en" },
];

const TFT = /\b(tft|set ?\d{2}|teamfight|augments?|compos?|ladder|master|challenger|patch ?\d{2})\b/i;

/** Whether a video of this channel is about TFT, judged from its title. */
export const isTftVideo = (c: TftChannel, title: string) => !c.onlyTft || TFT.test(title);
