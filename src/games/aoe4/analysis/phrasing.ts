import { tl } from "@/i18n/analysis-lang";

/**
 * Wordings for the Top 3 and the strengths, written the way a good coach (or a model like Haiku) would:
 * short sentences, the number first, one concrete action, a positive tone, in French and English.
 * Each text has a few variants so two games in a row do not read the same; the variant is picked from
 * the game, the player and the rule, so the same page always shows the same words.
 */

/** A French text and its English version. */
export type Line = [fr: string, en: string];

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** One of the variants, always the same for a given seed. */
export function variant(seed: string, options: Line[]): string {
  const [fr, en] = options[hash(seed) % options.length];
  return tl(fr, en);
}

/** Joins a list the way a sentence would: "a, b et c" / "a, b and c". */
export function listing(items: string[]): string {
  if (items.length <= 1) return items[0] ?? "";
  return `${items.slice(0, -1).join(", ")}${tl(" et ", " and ")}${items[items.length - 1]}`;
}

/** Capitalizes the first letter of a sentence that starts with a variable part. */
export const sentence = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);
