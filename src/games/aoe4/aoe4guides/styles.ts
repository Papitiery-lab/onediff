import type { BuildOrder } from "./types";

/** 1DIFF build styles, derived from the aoe4guides strategy and age timings. Order = display order. */
export const STYLES = [
  { id: "rush", label: "Rush", swatch: "bg-danger" },
  { id: "pression", label: "Pression Féodal", swatch: "bg-brand" },
  { id: "chateau", label: "Château rapide", swatch: "bg-mustard" },
  { id: "boom", label: "Boom", swatch: "bg-teal" },
  { id: "economie", label: "Économie", swatch: "bg-success" },
  { id: "imperial", label: "Impérial rapide", swatch: "bg-[#ff2f7d]" },
] as const;

export type StyleId = (typeof STYLES)[number]["id"];
export const isStyleId = (v: string): v is StyleId => STYLES.some((s) => s.id === v);
export const styleOf = (id: StyleId) => STYLES.find((s) => s.id === id)!;
const STYLE_EN: Record<StyleId, string> = { rush: "Rush", pression: "Feudal pressure", chateau: "Fast Castle", boom: "Boom", economie: "Economy", imperial: "Fast Imperial" };
/** Label of a style in the reader's language. */
export const styleLabel = (id: StyleId, lang: "fr" | "en" = "fr") => (lang === "en" ? STYLE_EN[id] : styleOf(id).label);

/** Imperial reached by 18:00 counts as a fast imperial, whatever the stated strategy. */
const FAST_IMPERIAL = 18 * 60;
const FAST_CASTLE = 9 * 60 + 30;

export function buildStyle(b: Pick<BuildOrder, "strategy" | "ageTimings">): StyleId {
  const t = b.ageTimings ?? {};
  if (t.imperial && t.imperial.t <= FAST_IMPERIAL) return "imperial";
  switch (b.strategy) {
    case "Rush":
    case "Cheese":
    case "Tower Rush":
      return "rush";
    case "Timing Attack":
      return "pression";
    case "Fast Castle":
      return "chateau";
    case "Boom":
      return "boom";
    case "Defensive":
      return "economie";
  }
  // No strategy given: guess from the castle timing.
  if (t.castle && t.castle.t <= FAST_CASTLE) return "chateau";
  if (!t.castle && t.feudal) return "pression";
  return "economie";
}
