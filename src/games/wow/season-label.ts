/** Raider.io names seasons in English ("MN Season 2"): in French the site says "Saison 2". */
export const seasonLabel = (name: string, lang: string): string => (lang === "fr" ? name.replace(/\b(?:[A-Z]{2,4} )?Season (\d+)/i, "Saison $1") : name);
