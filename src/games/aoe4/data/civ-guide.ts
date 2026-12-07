import { civLabel } from "@/games/aoe4/aoe4world/labels";
import GUIDE from "./civ-guide.json";
import GUIDE_EN from "./civ-guide-en.json";

/**
 * Civilization guide: official French texts of the game (description, civilization bonuses and
 * features, from data.aoe4world locales) and three keywords chosen for 1DIFF. Generated from the
 * project's AoE IV knowledge base (aoe4-civs.json). Keyed by aoe4world slug ("mongols").
 */
export type CivGuide = {
  code: string;
  variantOf: string | null;
  keywords: string[];
  description?: string;
  bonuses: string[];
  features: { title: string; text: string }[];
};

export const CIV_GUIDE = GUIDE as Record<string, CivGuide>;

type CivTexts = Pick<CivGuide, "description" | "bonuses" | "features" | "keywords">;

/** The guide in the requested language: English texts come from data.aoe4world, keywords stay 1DIFF's. */
export function civGuide(slug: string, lang: "fr" | "en" = "fr"): CivGuide {
  const g = CIV_GUIDE[slug];
  const en = (GUIDE_EN as Record<string, CivTexts>)[slug];
  return lang === "en" && en ? { ...g, ...en } : g;
}

export const isCivSlug = (s: string): boolean => s in CIV_GUIDE;

/** Every civilization, alphabetically in French, each variant right after its parent. */
export function orderedCivs(): { slug: string; guide: CivGuide }[] {
  const all = Object.entries(CIV_GUIDE).map(([slug, guide]) => ({ slug, guide }));
  const byName = (a: { slug: string }, b: { slug: string }) => civLabel(a.slug).localeCompare(civLabel(b.slug), "fr");
  const out: { slug: string; guide: CivGuide }[] = [];
  for (const parent of all.filter((c) => !c.guide.variantOf).sort(byName)) {
    out.push(parent);
    out.push(...all.filter((c) => c.guide.variantOf === parent.slug).sort(byName));
  }
  return out;
}

export const slugFromCode = (code: string) => Object.keys(CIV_GUIDE).find((s) => CIV_GUIDE[s].code === code);
