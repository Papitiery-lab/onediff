import type { ElementKey } from "../modes";
import { breedOf } from "./script";

/**
 * How each class is meant to be played, for the computer: how far from the enemy it likes to end its turn, what it opens with, what it saves for when it is hurt,
 * and what it casts each time it comes back. It leans on what creators say of each class in 3.8, and on what its spells do: opinions, not rules of the game.
 * It only weighs on the choice between good turns (brain.ts): a kill or a much better blow always wins.
 * Spells by their French name, as everywhere in the data.
 */
export type Plan = {
  /** Cells to the closest enemy at the end of the turn. */ near: [number, number];
  /** The same for a gear of that element, when its spells ask for another place. */ by?: Partial<Record<ElementKey, [number, number]>>;
  /** How much it cares for that distance. 1 = as much as the others. */ hold: number;
  /** The distance once it is badly hurt, for those who run. */ hurt?: [number, number];
  /** Cast in the first two turns. */ open: string[];
  /** Saved for when it is hurt. */ guard: string[];
  /** Cast each time it comes back: summons, bonuses, what the class is built on. */ keep: string[];
};
const PLANS: Record<number, Plan> = {
  // Féca: glyphs under the enemy, one armour at a time.
  1: { near: [2, 6], hold: 0.6, open: ["Rempart", "Bouclier Féca", "Vallée", "Terre Battue", "Terre Brûlée", "Prairie"], guard: ["Barricade", "Bastion", "Fortification", "Trêve", "Égide"], keep: ["Vallée", "Terre Battue", "Terre Brûlée", "Prairie", "Défiance", "Mise en Garde"] },
  // Osamodas: creatures first, itself behind them.
  2: { near: [5, 9], hold: 1, open: ["Piqûre Motivante", "Cortège Sauvage"], guard: ["Toison d'Or", "Communion Animale"], keep: ["Tofu", "Bouftou", "Crapipou", "Dragoune", "Ventritofu", "Bouflourd", "Crapipaud", "Dragonnet", "Scarafoudre", "Craquolosse", "Crocoléreux", "Sulfénix"] },
  // Enutrof: takes the MP away, from afar.
  3: { near: [5, 9], hold: 1, open: ["Sac Animé", "Musette Animée", "Coffre Animé", "Malle Animée", "Ruée vers l'Or"], guard: ["Corruption", "Retraite Anticipée", "Boîte de Pandore", "Tunnel de Fortune"], keep: ["Coffre Animé", "Malle Animée", "Pelle Animée", "Bêche Animée", "Avarice", "Âge d'Or"] },
  // Sram: hidden, in and out; runs once hurt.
  4: { near: [2, 6], hold: 0.5, hurt: [7, 14], open: ["Invisibilité", "Double", "Comploteur", "Concentration de Chakra", "Marque Mortuaire"], guard: ["Brume", "Dérobade", "Invisibilité"], keep: ["Double", "Comploteur", "Concentration de Chakra", "Injection Toxique"] },
  // Xélor: turn 1 sets up turn 2 (Synchro, Prémonition, Cadran), and ends on Conservation.
  5: { near: [3, 7], hold: 0.7, hurt: [6, 11], open: ["Synchro", "Prémonition", "Cadran de Xélor", "Conservation", "Complice", "Flou Temporel"], guard: ["Conservation", "Espace-temps", "Momification"], keep: ["Cadran de Xélor", "Synchro", "Prémonition", "Flou Temporel"] },
  // Ecaflip: wants the fight to start at turn 3, then up close.
  6: { near: [2, 6], hold: 0.5, open: ["Griffe Invocatrice", "Caresse Invocatrice", "Bonne Étoile", "Odorat"], guard: ["Seconde Chance", "Neuf Vies", "Château de Cartes"], keep: ["Griffe Invocatrice", "Caresse Invocatrice", "Tout ou Rien"] },
  // Eniripsa: its words on itself first, close enough to strike.
  // In Air it strikes from the longest range; in Earth it pushes, from close up; in Water and Fire its blows heal those around the target.
  7: { near: [3, 7], by: { agi: [5, 9], str: [2, 5], cha: [2, 6] }, hold: 0.6, hurt: [6, 11], open: ["Mot Stimulant", "Mot Galvanisant", "Mot Vivifiant", "Mot d'Amitié", "Mot Alchimique"], guard: ["Mot de Jouvence", "Fontaine de Jouvence", "Mot de Reconstitution"], keep: ["Mot d'Amitié", "Mot Stimulant"] },
  // Iop: at contact as soon as it can, its big blow every other turn.
  8: { near: [1, 2], hold: 1, open: ["Puissance", "Précipitation", "Friction"], guard: ["Vertu", "Vitalité", "Détermination"], keep: ["Épée du Jugement", "Colère de Iop", "Épée du Destin", "Friction", "Puissance"] },
  // Crâ: always from afar.
  9: { near: [7, 13], hold: 2, open: ["Tirs Éloignés", "Tirs Puissants", "Sentinelle", "Acuité Absolue"], guard: ["Balise de Survie", "Pas Chassé"], keep: ["Tirs Éloignés", "Tirs Puissants", "Sentinelle", "Acuité Absolue"] },
  // Sadida: its trees and dolls do the coming and going.
  10: { near: [5, 10], hold: 1, open: ["Arbre Feuillu", "La Folle Transmutée", "La Bloqueuse Transmutée", "La Surpuissante Transmutée"], guard: ["Harmonie", "Don Naturel", "La Gonflable", "La Gonflable Transmutée", "Altruisme Végétal"], keep: ["La Folle", "La Folle Transmutée", "La Bloqueuse", "La Bloqueuse Transmutée", "La Surpuissante", "La Surpuissante Transmutée", "La Sacrifiée", "La Sacrifiée Transmutée", "Malédiction Vaudou", "Chardons Ardents"] },
  // Sacrieur: at contact, its protections for turns 3 to 5.
  11: { near: [1, 1], hold: 1, open: ["Berserk", "Fluctuation", "Liens du Sang", "Épée Vorace"], guard: ["Couronne d'Épines", "Pilori", "Libation"], keep: ["Pacte de Sang", "Mutilation", "Épée Vorace"] },
  // Pandawa: carries, throws, protects itself.
  12: { near: [1, 3], hold: 0.8, open: ["Lien Spiritueux", "Ébriété", "Pandanlku"], guard: ["Fermentation", "Prohibition", "Lait de Bambou"], keep: ["Lien Spiritueux", "Fermentation"] },
  // Roublard: bombs first and well away from them.
  13: { near: [4, 9], hold: 1, open: ["Explobombe", "Tornabombe", "Bombe à Eau", "Sismobombe", "Poudre", "Plombage"], guard: ["Rémission", "Roublardise", "Casemate"], keep: ["Kaboom", "Poudre", "Détonateur"] },
  // Zobal: one mask to strike, another to hold.
  14: { near: [1, 4], hold: 0.7, open: ["Masque du Psychopathe", "Masque de l'Hystérique", "Transe", "Plastron"], guard: ["Masque de l'Intrépide", "Masque de l'Infatigable", "Plastron", "Ginga", "Diffraction", "Carnavalo"], keep: ["Plastron", "Transfiguration"] },
  // Steamer: a turret set up and grown, then from mid range.
  15: { near: [4, 8], hold: 1, open: ["Foreuse", "Harponneuse", "Gardienne", "Bathyscaphe", "Surtension", "Évolution"], guard: ["Scaphandre", "Blindage", "Gardienne", "Bathyscaphe"], keep: ["Foreuse", "Harponneuse", "Surtension"] },
  // Eliotrope: two portals, then through them.
  16: { near: [4, 9], hold: 1, open: ["Portail", "Cabale", "Stupeur"], guard: ["Orgueil", "Distribution", "Entraide"], keep: ["Cabale"] },
  // Huppermage: from mid range, its runes under the enemy.
  17: { near: [4, 9], hold: 0.9, open: ["Gardien Élémentaire", "Contribution"], guard: ["Bouclier Élémentaire"], keep: ["Gardien Élémentaire", "Sublimation", "Torrent Arcanique"] },
  // Ouginak: marks its prey, then does not leave it.
  18: { near: [1, 2], hold: 1, open: ["Proie", "Gibier", "Rogne", "Férocité", "Lance-roquet"], guard: ["Pelage Protecteur", "Apaisement", "Affection"], keep: ["Proie", "Gibier", "Férocité", "Rogne", "Acharnement", "Lance-roquet"] },
  // Forgelance: around its Lance, close enough for the big blows.
  20: { near: [1, 5], hold: 0.6, open: ["Lance à Incendie", "Fer Rouge", "Terre du Milieu"], guard: ["Phalange", "Oriflamme", "Étreinte de Valkyr", "Éclipse", "Parade"], keep: ["Fer Rouge", "Prélude au Fer", "Éclipse", "Muspel"] },
  // Bellaphone: the enemy inside its Bellaura, which grows before the big spells.
  21: { near: [1, 3], hold: 1, open: ["Inspiration", "Ovation", "Aubade"], guard: ["Chant Majestueux", "Khamsin", "Pic des Tempêtes"], keep: ["Ovation", "Extension du Territoire", "Aubade", "Creuset Écarlate", "Piliers de la Terre", "Cité Engloutie", "Royaume des Ombres"] },
};
export const planOf = (cls: string): Plan | null => PLANS[breedOf(cls)] ?? null;
/** Cells missing to be where the plan wants. */
export const outside = ([min, max]: [number, number], away: number) => Math.max(0, min - away, away - max);
