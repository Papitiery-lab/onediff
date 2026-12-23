/** Raider.io names seasons in English with the expansion code ("MN Season 2"): the site says "Saison 2" in French and "Season 2" in English. */
export const seasonLabel = (name: string, lang: string): string => name.replace(/\b(?:[A-Z]{2,4} )?Season (\d+)/i, lang === "fr" ? "Saison $1" : "Season $1");
