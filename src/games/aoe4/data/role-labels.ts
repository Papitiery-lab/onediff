import type { Lang } from "@/i18n/format";
import type { Group } from "./encyclopedia";

/** English texts of the encyclopedia groups, keyed by their French text (the catalogue is written in French). */
const EN: Record<string, string> = {
  "Infanterie de mêlée": "Melee infantry", "Lanciers, hommes d'armes et leurs variantes": "Spearmen, men-at-arms and their variants",
  "Infanterie à distance": "Ranged infantry", "Archers, arbalétriers, armes à poudre": "Archers, crossbowmen, gunpowder units",
  "Cavalerie de mêlée": "Melee cavalry", "Éclaireurs, cavaliers, chevaliers, éléphants": "Scouts, horsemen, knights, elephants",
  "Cavalerie à distance": "Ranged cavalry", "Archers montés et chameaux archers": "Horse archers and camel archers",
  "Siège": "Siege", "Béliers, mangonneaux, trébuchets, canons": "Rams, mangonels, trebuchets, cannons",
  "Religieux": "Religious", "Moines, imams, chamans et soigneurs": "Monks, imams, shamans and healers",
  "Navires": "Ships", "Économie": "Economy", "Villageois, marchands et bétail": "Villagers, traders and livestock",
  "Héros et chefs": "Heroes and leaders", "Autres": "Other", "Renforts, armées appelées, unités spéciales": "Reinforcements, summoned armies, special units",
  "Monuments de départ": "Starting landmarks", "Présents dès le début de la partie": "Present from the start of the game",
  "Monuments de l'âge féodal": "Feudal Age landmarks", "Construits à l'âge sombre pour passer à l'âge féodal": "Built in the Dark Age to reach the Feudal Age",
  "Monuments de l'âge des châteaux": "Castle Age landmarks", "Construits à l'âge féodal pour passer à l'âge des châteaux": "Built in the Feudal Age to reach the Castle Age",
  "Monuments de l'âge impérial": "Imperial Age landmarks", "Construits à l'âge des châteaux pour passer à l'âge impérial": "Built in the Castle Age to reach the Imperial Age",
  "Merveilles": "Wonders", "Militaires": "Military", "Défense": "Defense", "Religion": "Religion",
  "Bonus, choix de héros et effets sans bâtiment": "Bonuses, hero choices and effects with no building",
  "Monuments et bâtiments de civilisation": "Landmarks and civilization buildings",
};
/** A group's label or hint in the reader's language (the French text when there is no English one). */
export const groupText = (fr: string | undefined, lang: Lang) => (fr === undefined ? undefined : lang === "en" ? (EN[fr] ?? fr) : fr);
export const groupLabel = (g: Group, lang: Lang) => groupText(g.label, lang) as string;
export const groupHint = (g: Group, lang: Lang) => groupText(g.hint, lang);
