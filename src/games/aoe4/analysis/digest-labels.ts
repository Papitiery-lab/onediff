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

/** What each title means, for the tip on hover (Martin, 06/12: « Pilier, qu'est-ce que c'est ? »). Keyed by title id. */
const HELP: Record<string, { fr: string; en: string }> = {
  mvp: { fr: "Le joueur de l'équipe gagnante qui a le plus pesé sur la partie : dégâts, kills, économie et technologies réunis.", en: "The winning-team player who weighed most on the game: damage, kills, economy and technology together." },
  general: { fr: "Le plus haut score militaire de la partie : celui qui a le mieux géré ses combats et son armée.", en: "The highest military score of the game: whoever fought and handled their army best." },
  savant: { fr: "Le plus haut score technologique : celui qui a recherché le plus de technologies et d'améliorations.", en: "The highest technology score: whoever researched the most technologies and upgrades." },
  intendant: { fr: "Celui qui a récolté le plus de ressources de la partie : la meilleure économie.", en: "Whoever gathered the most resources in the game: the best economy." },
  boucher: { fr: "Celui qui a tué le plus d'unités ennemies.", en: "Whoever killed the most enemy units." },
  porte: { fr: "Victoire avec le plus petit score de l'équipe : tes coéquipiers ont fait le gros du travail.", en: "A win with the lowest score of the team: your teammates did most of the work." },
  pilier: { fr: "Le meilleur score d'une équipe battue : tu as tenu bon, même si la partie est perdue.", en: "The best score of a losing team: you held on even though the game was lost." },
  pille: { fr: "Tu as perdu au moins 10 villageois : ton économie a été attaquée de près.", en: "You lost at least 10 villagers: your economy was hit hard." },
  murs: { fr: "Tu as perdu au moins 8 bâtiments : ta base a été beaucoup attaquée.", en: "You lost at least 8 buildings: your base was attacked a lot." },
  pacifiste: { fr: "Presque aucun kill (2 ou moins) dans une partie de plus de 12 minutes.", en: "Almost no kills (2 or fewer) in a game longer than 12 minutes." },
};

export const titleHelp = (id: string | undefined, lang: Lang): string | undefined => (id ? HELP[id]?.[lang] : undefined);
