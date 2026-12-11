import type { RawParticipant } from "../riot/match";
import type { Rating } from "./rating";

// Advice from LoL coaches, shown on the analysis of a game as an opinion (never a measure, never in the score).
// Each tip is a short paraphrase of a lesson with its source, chosen from what the game shows about the player.
// Source of the first ones: Skill Capped, "What I WISH I Knew Before Playing 32,000 Games" (Hector, Challenger), read 11/12.

export type CoachTip = { id: string; fr: string; en: string; source: string };
type Lang = "fr" | "en";

const SC = "Skill Capped · What I WISH I Knew Before Playing 32,000 Games";

export const COACH_TIPS: Record<string, CoachTip> = {
  breakpoints: {
    id: "breakpoints",
    fr: "Apprends les points de rupture de ton champion : à quel niveau et avec quelle combinaison de sorts et d'attaques tu tues une vague en un coup. En haut niveau, on connaît chaque point de rupture et chaque achat d'objet qui en change un. Tes décisions en lane deviennent instantanées.",
    en: "Learn your champion's breakpoints: at which level and with which mix of spells and auto attacks you kill a wave in one go. High-elo players know every breakpoint, and which item purchase changes one. Your lane decisions become instant.",
    source: SC,
  },
  halfItem: {
    id: "halfItem",
    fr: "La règle du .5 : ta puissance monte quand tu finis un objet, pas quand tu achètes des composants. Cherche le combat quand tu as un objet complet de plus que l'adversaire (1 objet contre 1,5, c'est trop tôt ; 2 contre 1,5, c'est le bon moment). Planifie tes retours en base pour finir un objet avec l'or exact.",
    en: "The .5 rule: your power jumps when you finish an item, not when you buy components. Look for the fight when you have one more completed item than your opponent (1 vs 1.5 is too early; 2 vs 1.5 is the window). Plan your recalls to finish an item with the exact gold.",
    source: SC,
  },
  options: {
    id: "options",
    fr: "Garde un maximum d'options le plus longtemps possible. Un adversaire qui a lancé son sort d'engagement n'a plus qu'une seule façon de jouer : kite, esquive et récolte de l'information avant de t'engager. Évite aussi de forcer un objectif comme le Baron, tu t'obliges à y rester.",
    en: "Keep as many options open for as long as possible. An opponent who spent their engage spell has only one way left to play: kite, dodge and gather information before you commit. Avoid forcing an objective like Baron too: it locks you into the fight.",
    source: SC,
  },
  fearless: {
    id: "fearless",
    fr: "Joue sans peur du résultat d'une seule partie : prends la décision qui te semble la meilleure même si elle peut échouer. Tu progresses plus vite, et le rang suit.",
    en: "Play without fear of one game's result: take the decision you think is best even if it may fail. You improve faster, and the rank follows.",
    source: SC,
  },
};

/** 1 or 2 tips that fit the game: weak farm → breakpoints, many deaths → options and the .5 rule, otherwise mindset. */
export function coachFor(p: RawParticipant, rating: Rating, minutes: number, lang: Lang): { text: string; source: string }[] {
  if (minutes < 8) return [];
  const ids: string[] = [];
  const farm = rating.axes.farm;
  if (farm !== undefined && farm < 60) ids.push("breakpoints");
  if (p.deaths >= 6 || p.deaths / minutes > 0.25) ids.push("options");
  if (p.deaths >= 5 && ids.length < 2) ids.push("halfItem");
  if (ids.length === 0) ids.push(p.win ? "halfItem" : "fearless");
  return ids.slice(0, 2).map((id) => ({ text: COACH_TIPS[id][lang], source: COACH_TIPS[id].source }));
}
