import { civLabel } from "../aoe4world/labels";

// aoe4guides uses 3-letter civilization codes; aoe4world uses slugs.

export const CIVS = {
  ABB: { label: "Abbassides", slug: "abbasid_dynasty" },
  AYY: { label: "Ayyoubides", slug: "ayyubids" },
  BYZ: { label: "Byzantins", slug: "byzantines" },
  CHI: { label: "Chinois", slug: "chinese" },
  DEL: { label: "Sultanat de Delhi", slug: "delhi_sultanate" },
  DRA: { label: "Ordre du Dragon", slug: "order_of_the_dragon" },
  ENG: { label: "Anglais", slug: "english" },
  FRE: { label: "Français", slug: "french" },
  GOH: { label: "Horde d'or", slug: "golden_horde" },
  HOL: { label: "Maison de Lancastre", slug: "house_of_lancaster" },
  HRE: { label: "Saint-Empire", slug: "holy_roman_empire" },
  JAP: { label: "Japonais", slug: "japanese" },
  JDA: { label: "Jeanne d'Arc", slug: "jeanne_darc" },
  JIN: { label: "Dynastie Jin", slug: "jin_dynasty" },
  KTE: { label: "Templiers", slug: "knights_templar" },
  MAC: { label: "Dynastie macédonienne", slug: "macedonian_dynasty" },
  MAL: { label: "Maliens", slug: "malians" },
  MON: { label: "Mongols", slug: "mongols" },
  OTT: { label: "Ottomans", slug: "ottomans" },
  RUS: { label: "Rus", slug: "rus" },
  SCO: { label: "Écossais", slug: "scots" },
  SEN: { label: "Daimyos Sengoku", slug: "sengoku_daimyo" },
  TUG: { label: "Dynastie Tughlaq", slug: "tughlaq_dynasty" },
  VIK: { label: "Vikings", slug: "vikings" },
  ZXL: { label: "Héritage de Zhu Xi", slug: "zhu_xis_legacy" },
} as const;

export type CivCode = keyof typeof CIVS;

export const isCivCode = (v: unknown): v is CivCode => typeof v === "string" && v in CIVS;
export const civCodeLabel = (code?: string, lang: "fr" | "en" = "fr") =>
  isCivCode(code) ? (civLabel(CIVS[code].slug, lang)) : (code ?? (lang === "en" ? "All" : "Toutes"));
export const civCodeFromSlug = (slug: string): CivCode | undefined =>
  (Object.keys(CIVS) as CivCode[]).find((c) => CIVS[c].slug === slug);

const STRATEGIES: Record<string, string> = {
  Rush: "Rush",
  "Fast Castle": "Château rapide",
  Boom: "Économie",
  "Timing Attack": "Attaque à timing",
  Cheese: "Surprise",
  "Tower Rush": "Rush de tours",
  Defensive: "Défensif",
};
export const strategyLabel = (s?: string) => (s ? (STRATEGIES[s] ?? s) : undefined);

const MAPS: Record<string, [string, string]> = { Land: ["Terre", "Land"], Water: ["Eau", "Water"], Hybrid: ["Hybride", "Hybrid"] };
export const mapLabel = (m?: string, lang: "fr" | "en" = "fr") => (m ? (MAPS[m]?.[lang === "en" ? 1 : 0] ?? m) : undefined);

export const AGES = ["", "Âge sombre", "Âge féodal", "Âge des châteaux", "Âge impérial"] as const;
