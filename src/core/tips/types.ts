// Common format of the tips extracted from coaching videos, for every game (scripts/video-tips.mjs writes src/core/tips/<game>.json).
export type Tip = {
  id: string;
  game: string;
  /** YouTube id of the video it was learned from (a link, never a copy of the video). */
  video: string;
  channel?: string;
  fr: string;
  en: string;
  tags: string[];
  /** Rank range it helps most. */
  level: "low" | "mid" | "high";
};
