import { OPENING_STYLE, type OpeningKey } from "./insights";

/**
 * Scouting report on another player (Martin, 17/12 : « fiche adversaire »): the openings seen in
 * their last games and what to do against that style. Pure: the profile page gives the digests it
 * already shows, the live game the ones of each opponent's recent games.
 */
type Lang = "fr" | "en";
export type ScoutOpening = { key: OpeningKey; label: string; count: number };
export type ScoutReport = { openings: ScoutOpening[]; read: number; style: "aggressive" | "greedy" | "balanced" | null; advice: string | null };

const LABELS: Record<OpeningKey, [string, string]> = {
  dark_rush: ["Rush à l'Âge sombre", "Dark Age rush"],
  feudal_rush: ["Rush féodal", "Feudal rush"],
  towers: ["Tours en Féodal", "Feudal towers"],
  boom: ["Boom", "Boom"],
  fast_castle: ["Château rapide", "Fast Castle"],
  semi_fast_castle: ["Château semi-rapide", "Semi-fast Castle"],
  standard: ["Ouverture standard", "Standard opening"],
};
export const openingLabel = (key: OpeningKey, lang: Lang) => LABELS[key][lang === "en" ? 1 : 0];

/** What to do against a style. Same reading as the game analysis (matchup.ts): hold an all-in, punish greed. */
const ADVICE: Record<"aggressive" | "greedy" | "balanced", [string, string]> = {
  aggressive: [
    "Il attaque tôt : éclaire-le vers 4:00, garde des lanciers ou des archers à la maison et une tour près de tes ressources, rentre les villageois au centre-ville, puis contre-attaque quand son armée recule.",
    "They attack early: scout them around 4:00, keep spearmen or archers at home and a tower near your resources, garrison villagers in the town center, then counter-attack when their army pulls back.",
  ],
  greedy: [
    "Il mise sur l'éco ou un Château rapide : mets-lui la pression en Féodal (raids sur l'or et le bois, villageois loin du centre-ville), ou booste plus fort que lui.",
    "They play greedy (boom or fast Castle): pressure them in Feudal (raids on gold and wood, villagers far from the town center), or out-boom them.",
  ],
  balanced: [
    "Ouvertures classiques : joue ton plan, éclaire son passage en Féodal pour voir son armée et adapte tes contres.",
    "Standard openings: play your plan, scout their Feudal to see their army and adapt your counters.",
  ],
};

/** At least this many recognised openings before a style is called. */
export const MIN_READ = 2;

export function scoutReport(openings: (OpeningKey | null | undefined)[], lang: Lang): ScoutReport {
  const keys = openings.filter((k): k is OpeningKey => !!k && k in LABELS);
  const counts = new Map<OpeningKey, number>();
  for (const k of keys) counts.set(k, (counts.get(k) ?? 0) + 1);
  const list = [...counts].sort((a, b) => b[1] - a[1]).map(([key, count]) => ({ key, label: openingLabel(key, lang), count }));
  if (keys.length < MIN_READ) return { openings: list, read: keys.length, style: null, advice: null };
  // The style seen in most games; aggression wins a tie (the costly one to miss).
  const byStyle = { aggressive: 0, greedy: 0, balanced: 0 };
  for (const k of keys) byStyle[OPENING_STYLE[k]]++;
  const style = (["aggressive", "greedy", "balanced"] as const).reduce((best, s) => (byStyle[s] > byStyle[best] ? s : best), "aggressive");
  return { openings: list, read: keys.length, style, advice: ADVICE[style][lang === "en" ? 1 : 0] };
}
