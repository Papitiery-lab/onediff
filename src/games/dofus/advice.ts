import advice from "./data/advice.json";

/**
 * Class advice, taken from videos: every tip names its source (creator, video, and the moment in the video).
 * Nothing is written here without a source; a class with no tip only shows the facts from our data.
 * Filled by scripts/dofus-tips.mjs from the series "Dans la tête du TOP 1" (Tetrapleg-Hic), read and checked beforehand.
 */
export type TipKind = "stuff" | "plan" | "matchup" | "reflex" | "mistake" | "tip";
/** In the order they are read. */
export const TIP_KINDS: TipKind[] = ["plan", "stuff", "matchup", "reflex", "mistake", "tip"];
export type Tip = {
  kind: TipKind;
  /** The advice, in the creator's spirit and in our words (never a copy of the subtitles). */
  text: { fr: string; en?: string };
  /** A few words that sum it up, and what to do in order. Only in French: the English text says it all. */
  title?: string;
  steps?: string[];
  /** 0: to start with, 2: for those who know the class. */
  level?: 0 | 1 | 2;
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
/** The easiest first. */
export const adviceFor = (slug: string): Tip[] => [...(ADVICE[slug] ?? [])].sort((a, b) => (a.level ?? 1) - (b.level ?? 1));
/** What the players of the other classes do against this one. */
export const adviceAgainst = (slug: string): (Tip & { by: string })[] => Object.entries(ADVICE).flatMap(([by, l]) => (by === slug ? [] : l.filter((t) => t.kind === "matchup" && t.vs === slug).map((t) => ({ ...t, by }))));
export const sourceUrl = (s: Tip["source"]) => `https://www.youtube.com/watch?v=${s.video}${s.t ? `&t=${Math.floor(s.t)}s` : ""}`;
