// Where a LoL tournament is played, from the name of its league (PandaScore gives no region). Pairs of
// [league pattern, French, English]; the first match wins, so the specific ones come first.
const REGIONS: [RegExp, string, string][] = [
  [/\b(MSI|Worlds|World Championship|First Stand|Esports World Cup|EWC)\b/i, "International", "International"],
  [/\bEMEA Masters\b/i, "Europe, Moyen-Orient, Afrique", "Europe, Middle East, Africa"],
  [/\bLEC\b/i, "Europe (EMEA)", "Europe (EMEA)"],
  [/\bLFL\b/i, "France", "France"],
  [/\bPrime League\b/i, "Allemagne", "Germany"],
  [/\b(Superliga|LVP)\b/i, "Espagne", "Spain"],
  [/\bNLC\b/i, "Europe du Nord", "Northern Europe"],
  [/\bUltraliga\b/i, "Pologne", "Poland"],
  [/\bHitpoint\b/i, "Tchéquie et Slovaquie", "Czechia and Slovakia"],
  [/\bGreek Legends\b/i, "Grèce", "Greece"],
  [/\bRoad of Legends\b/i, "Portugal", "Portugal"],
  [/\bLIT\b|\bLegends Italian\b/i, "Italie", "Italy"],
  [/\bTCL\b/i, "Turquie", "Turkey"],
  [/\bLCK\b/i, "Corée du Sud", "South Korea"],
  [/\bLPL\b/i, "Chine", "China"],
  [/\bLJL\b/i, "Japon", "Japan"],
  [/\bVCS\b/i, "Vietnam", "Vietnam"],
  [/\b(LCP|PCS)\b/i, "Asie-Pacifique", "Asia-Pacific"],
  [/\bLCS\b/i, "Amérique du Nord", "North America"],
  [/\bLTA\b/i, "Amériques", "Americas"],
  [/\bCBLOL\b/i, "Brésil", "Brazil"],
  [/\bLLA\b/i, "Amérique latine", "Latin America"],
  [/\bArabian League\b/i, "Moyen-Orient et Afrique du Nord", "Middle East and North Africa"],
];

/** Region or country that hosts the league of a tournament, or null when the name says nothing. */
export function regionOf(name: string, lang: "fr" | "en"): string | null {
  const hit = REGIONS.find(([re]) => re.test(name));
  return hit ? (lang === "fr" ? hit[1] : hit[2]) : null;
}
