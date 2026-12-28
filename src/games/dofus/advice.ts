import advice from "./data/advice.json";

/**
 * Class advice, taken from videos: every tip names its source (creator, video, and the moment in the video).
 * Nothing is written here without a source; a class with no tip only shows the facts from our data.
 * Filled after reading the subtitles (series "Dans la tête du TOP 1", Tetrapleg-Hic).
 */
export type TipKind = "stuff" | "plan" | "matchup" | "mistake";
export const TIP_KINDS: TipKind[] = ["stuff", "plan", "matchup", "mistake"];
export type Tip = {
  kind: TipKind;
  /** The advice, in the creator's spirit and in our words (never a copy of the subtitles). */
  text: { fr: string; en?: string };
  /** Matchup tips: the opposing class slug. */
  vs?: string;
  source: {
    /** YouTube video id. */
    video: string;
    /** Channel name as displayed. */
    creator: string;
    /** Who is playing, when different from the creator (the guest of the episode). */
    player?: string;
    /** Seconds from the start of the video. */
    t?: number;
  };
};

export const ADVICE = advice as unknown as Record<string, Tip[]>;
export const adviceFor = (slug: string): Tip[] => ADVICE[slug] ?? [];
export const sourceUrl = (s: Tip["source"]) => `https://www.youtube.com/watch?v=${s.video}${s.t ? `&t=${Math.floor(s.t)}s` : ""}`;
