import { FOREVER_VIDEO_LIST } from "@/games/wow/forever-video-list";
import type { SavoirEntry } from "@/games/wow/savoir";

type Bi = { fr: string; en: string };

/** The part of a tip's title before " (Forever)": the boss, dungeon or profession the tip is about ("Onyxia (Forever) : …"). */
export const prefixOf = (title: string) => title.split(" (Forever)")[0].split(" : ")[0].trim();

/** Raids and dungeons of the creators' videos, with the names their tips start with. Order = display order. */
export type EncounterGroup = { id: string; kind: "raid" | "dungeon"; name: Bi; names: string[] };
export const ENCOUNTER_GROUPS: EncounterGroup[] = [
  { id: "barrow-deeps", kind: "raid", name: { fr: "Profondeurs des Saisons (10 joueurs)", en: "Barrow Deeps (10 players)" }, names: ["Profondeurs des Saisons", "Froidhurle", "Khalith", "Amethrax", "Ravus et Darlissa", "Elder Tangleclaw", "Del'lynar Chantebois", "Puits du chagrin", "Sonya Sanctombre"] },
  { id: "onyxia", kind: "raid", name: { fr: "Repaire d'Onyxia (40 joueurs)", en: "Onyxia's Lair (40 players)" }, names: ["Onyxia"] },
  { id: "hyjal", kind: "raid", name: { fr: "Sommet d'Hyjal (20 joueurs)", en: "Hyjal Summit (20 players)" }, names: ["Sommet d'Hyjal", "Council of Thorns et Wild King", "Kathris"] },
  { id: "raids", kind: "raid", name: { fr: "Raids en général", en: "Raids in general" }, names: ["Raids", "Tank"] },
  { id: "scholomance", kind: "dungeon", name: { fr: "Scholomance", en: "Scholomance" }, names: ["Scholomance", "Cliquettripes", "Dame Illucia Barov", "Docteur Theolen Krastinov", "Gardien du savoir Polkelt", "Instructeur Malicia", "Kirtonos le Héraut", "Le Voracien", "Ras Murmegivre", "Seigneur Alexei Barov", "Sombre Maître Gandling", "Vectus"] },
  { id: "shadowfang", kind: "dungeon", name: { fr: "Donjon d'Ombrecroc", en: "Shadowfang Keep" }, names: ["Donjon d'Ombrecroc", "Lyn l'Ignoré", "Atrexis le Chevalier de la tombe", "Anomalie arcanique", "Énigme arcanique", "Sentinelle instable et Ancien gangrené"] },
  { id: "dalaran", kind: "dungeon", name: { fr: "Cité de Dalaran", en: "City of Dalaran" }, names: ["Cité de Dalaran"] },
  { id: "dungeons", kind: "dungeon", name: { fr: "Donjons en général", en: "Dungeons in general" }, names: ["Donjon"] },
];

/** Every name above, to keep these tips out of the generic lists. */
export const ENCOUNTER_NAMES = new Set(ENCOUNTER_GROUPS.flatMap((g) => g.names));
export const isEncounterTip = (e: Pick<SavoirEntry, "t">) => ENCOUNTER_NAMES.has(prefixOf(e.t));

/** Professions, in display order; "Or" first. Their tips start with the profession's name ("Forge (Forever) : …"). */
export const PROFESSIONS: { id: string; fr: string; en: string }[] = [
  { id: "or", fr: "Or", en: "Gold" },
  { id: "alchimie", fr: "Alchimie", en: "Alchemy" },
  { id: "forge", fr: "Forge", en: "Blacksmithing" },
  { id: "ingenierie", fr: "Ingénierie", en: "Engineering" },
  { id: "enchantement", fr: "Enchantement", en: "Enchanting" },
  { id: "couture", fr: "Couture", en: "Tailoring" },
  { id: "travail-du-cuir", fr: "Travail du cuir", en: "Leatherworking" },
  { id: "cuisine", fr: "Cuisine", en: "Cooking" },
  { id: "secourisme", fr: "Secourisme", en: "First Aid" },
  { id: "herboristerie", fr: "Herboristerie", en: "Herbalism" },
  { id: "minage", fr: "Minage", en: "Mining" },
  { id: "depecage", fr: "Dépeçage", en: "Skinning" },
  { id: "peche", fr: "Pêche", en: "Fishing" },
  { id: "metiers", fr: "Métiers en général", en: "Professions in general" },
];
const PROF_BY_PREFIX: Record<string, string> = { Or: "or", Alchimie: "alchimie", Forge: "forge", Ingénierie: "ingenierie", Enchantement: "enchantement", Couture: "couture", "Travail du cuir": "travail-du-cuir", Cuisine: "cuisine", Secourisme: "secourisme", Herboristerie: "herboristerie", Minage: "minage", Dépeçage: "depecage", Pêche: "peche", Métiers: "metiers" };
export const professionOf = (e: Pick<SavoirEntry, "t">) => PROF_BY_PREFIX[prefixOf(e.t)] ?? null;

/** A tip with prices or gold per hour: it depends on the day of the video. */
export const hasMoney = (e: Pick<SavoirEntry, "f">) => /\d\s?(po|pa|pc)\b|\bpo\s?(\/|par)\s?(h|heure)|\d\s?(k|m)\s?(po|gold)|\bmillions? de po|par heure|\/\s?h\b/i.test(e.f);

const DATES = new Map(FOREVER_VIDEO_LIST.map((v) => [v.id, v.date]));
/** "2026-12-16" → "16/12/2026" (or "December 16, 2026") when the video is in our list, else null. */
export function videoDate(id: string, lang: "fr" | "en"): string | null {
  const d = DATES.get(id);
  if (!d) return null;
  const [y, m, day] = d.split("-").map(Number);
  return lang === "en" ? new Date(Date.UTC(y, m - 1, day)).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }) : `${String(day).padStart(2, "0")}/${String(m).padStart(2, "0")}/${y}`;
}
