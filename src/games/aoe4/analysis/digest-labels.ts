import type { Lang } from "@/i18n/format";

/**
 * English names of the openings and titles that the analysis writes in French (Martin, 06/12:
 * the history showed them in French on the English site). Keyed by the French label, which is
 * also what the stored digests and the statistics tallies hold.
 */
const EN: Record<string, string> = {
  "Rush à l'Âge sombre": "Dark Age rush",
  "Rush féodal": "Feudal rush",
  "Tours en Féodal": "Feudal towers",
  "Boom à 2 centres-villes": "2 Town Center boom",
  "Boom à 3 centres-villes": "3 Town Center boom",
  "Château rapide": "Fast Castle",
  "Château semi-rapide": "Semi-fast Castle",
  "Ouverture standard": "Standard opening",
  MVP: "MVP",
  "Le général": "The General",
  "Le savant": "The Scholar",
  "L'intendant": "The Steward",
  "Le boucher": "The Butcher",
  Porté: "Carried",
  "Le pilier": "The Pillar",
  Pillé: "Raided",
  "Murs de papier": "Paper walls",
  Pacifiste: "Pacifist",
};

/** An opening or title label in the page's language. */
export const digestLabel = (fr: string, lang: Lang) => (lang === "en" ? (EN[fr] ?? fr) : fr);
