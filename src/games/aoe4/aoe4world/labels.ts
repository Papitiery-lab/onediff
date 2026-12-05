// French labels for aoe4world identifiers. Unknown ids fall back to a readable form.

const CIVS: Record<string, string> = {
  abbasid_dynasty: "Abbassides",
  ayyubids: "Ayyoubides",
  byzantines: "Byzantins",
  chinese: "Chinois",
  delhi_sultanate: "Sultanat de Delhi",
  english: "Anglais",
  french: "Français",
  golden_horde: "Horde d'or",
  holy_roman_empire: "Saint-Empire",
  house_of_lancaster: "Maison de Lancastre",
  japanese: "Japonais",
  jin_dynasty: "Dynastie Jin",
  jeanne_darc: "Jeanne d'Arc",
  knights_templar: "Templiers",
  macedonian_dynasty: "Dynastie macédonienne",
  malians: "Maliens",
  mongols: "Mongols",
  order_of_the_dragon: "Ordre du Dragon",
  ottomans: "Ottomans",
  rus: "Rus",
  scots: "Écossais",
  sengoku_daimyo: "Daimyos Sengoku",
  tughlaq_dynasty: "Dynastie Tughlaq",
  vikings: "Vikings",
  zhu_xis_legacy: "Héritage de Zhu Xi",
};

const MODES: Record<string, string> = {
  rm_solo: "Classé 1v1",
  rm_1v1: "Classé 1v1",
  rm_team: "Classé équipe",
  rm_1v1_elo: "Classé 1v1 (Elo)",
  rm_2v2_elo: "Classé 2v2 (Elo)",
  rm_3v3_elo: "Classé 3v3 (Elo)",
  rm_4v4_elo: "Classé 4v4 (Elo)",
  qm_1v1: "Partie rapide 1v1",
  qm_2v2: "Partie rapide 2v2",
  qm_3v3: "Partie rapide 3v3",
  qm_4v4: "Partie rapide 4v4",
  rm_2v2: "Classé 2v2",
  rm_3v3: "Classé 3v3",
  rm_4v4: "Classé 4v4",
};

function humanize(id: string): string {
  const s = id.replace(/_/g, " ");
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** Every civilization aoe4world knows (variants included), in aoe4world ids. */
export const CIV_IDS = Object.keys(CIVS);

export const civLabel = (id: string) => CIVS[id] ?? humanize(id);
export const modeLabel = (id: string) => MODES[id] ?? humanize(id);

export function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.round(seconds % 60);
  return `${m} min ${s.toString().padStart(2, "0")}`;
}

const WIN_REASONS: Record<string, string> = {
  Surrender: "abandon",
  Conquest: "conquête",
  Wonder: "merveille",
  Religious: "victoire religieuse",
  Sacred: "sites sacrés",
  Culture: "culture",
};

export const winReasonLabel = (id: string) => WIN_REASONS[id] ?? id;

/**
 * Display order of modes, the same everywhere: solo ladder, team ladder, then ranked
 * 1v1 → 4v4, then quick match 1v1 → 4v4. Other modes (events, custom, …) are not listed.
 */
export function modeOrder(id: string): number {
  if (id === "rm_solo" || id === "rm_1v1") return 0;
  if (id === "rm_team") return 1;
  const m = /^(rm|qm)_(\d)v\d(_elo)?$/.exec(id);
  if (!m) return Infinity;
  return (m[1] === "rm" ? 10 : 20) + Number(m[2]);
}
export const isListedMode = (id: string) => Number.isFinite(modeOrder(id));
export const byModeOrder = (a: string, b: string) => modeOrder(a) - modeOrder(b);
