import FR from "./fr-lines.json";

/**
 * French reading of Relic's English patch lines (fetched from the wiki, which only has English).
 * 1) a committed dictionary of exact lines (fr-lines.json, written by hand for the recent patches),
 * 2) rules for the very regular "X cost reduced from A → B" lines,
 * 3) otherwise the English line is kept as is (the page says so).
 * Unit, building and technology names stay in English: they are the names of the patch notes.
 */

const DICT = FR as Record<string, string>;

const RES: [RegExp, string][] = [
  [/\bFood\b/g, "Nourriture"],
  [/\bWood\b/g, "Bois"],
  [/\bGold\b/g, "Or"],
  [/\bStone\b/g, "Pierre"],
  [/\bSilver\b/g, "Argent"],
  [/\bseconds?\b/g, "secondes"],
  [/\bFeudal Age\b/g, "âge féodal"],
  [/\bCastle Age\b/g, "âge des Châteaux"],
  [/\bImperial Age\b/g, "âge impérial"],
  [/\bDark Age\b/g, "âge sombre"],
];
const values = (s: string) => RES.reduce((acc, [re, to]) => acc.replace(re, to), s.replace(/\b(food|wood|gold|stone|silver)\b/g, (w) => w[0].toUpperCase() + w.slice(1)));

// Longest first: "movement speed" must win over "speed".
const STATS: [string, string][] = [
  ["production time", "temps de production"],
  ["build time", "temps de construction"],
  ["research time", "temps de recherche"],
  ["movement speed", "vitesse de déplacement"],
  ["move speed", "vitesse de déplacement"],
  ["attack speed", "vitesse d'attaque"],
  ["projectile speed", "vitesse des projectiles"],
  ["gather rate bonus", "bonus de collecte"],
  ["gather rate", "taux de collecte"],
  ["gold generation rate", "production d'or"],
  ["sight range", "vision"],
  ["bonus damage", "dégâts bonus"],
  ["melee armor", "armure de mêlée"],
  ["ranged armor", "armure à distance"],
  ["fire armor", "armure anti-feu"],
  ["health", "points de vie"],
  ["damage", "dégâts"],
  ["cost", "coût"],
  ["cooldown", "délai de récupération"],
  ["range", "portée"],
  ["population cost", "coût en population"],
  ["armor", "armure"],
  ["speed", "vitesse"],
];
const STAT_RE = new RegExp(`^(.*?)\\s*\\b(${STATS.map(([e]) => e).sort((a, b) => b.length - a.length).join("|")})\\b\\s*(.*)$`, "i");
const stat = (en: string) => STATS.find(([e]) => e === en.toLowerCase())?.[1] ?? en;

const DIR: Record<string, string> = {
  increased: "en hausse",
  improved: "en hausse",
  reduced: "en baisse",
  decreased: "en baisse",
  lowered: "en baisse",
  changed: "modifié",
  adjusted: "ajusté",
};

/** "Mounted Villager cost increased from 65 Food 50 Gold → 70 Food 50 Gold." */
function rule(text: string): string | null {
  const m = text.match(/^(.*?)\s+(increased|improved|reduced|decreased|lowered|changed|adjusted)\s+(?:from\s+)?(.+?)\s*(?:→|->|\sto\s)\s*(.+?)(?:\.(\s.*)?)?$/);
  if (!m) return null;
  const [, subject, verb, a, b, rest] = m;
  const s = subject.match(STAT_RE);
  // Only the plain "<Name> <stat>" shape: anything wordier needs a hand-written line.
  if (!s || s[3] || rest || s[1].split(" ").length > 4 || /\b(for|per|vs|to|of|when|from|bonus)\b/i.test(s[1])) return null;
  const st = stat(s[2]);
  const head = s[1] ? `${s[1]} : ${st}` : st[0].toUpperCase() + st.slice(1);
  return `${head} ${DIR[verb]}, de ${values(a)} à ${values(b)}.`;
}

export function translateLine(text: string, lang: "fr" | "en"): { text: string; translated: boolean } {
  if (lang === "en") return { text, translated: false };
  const hit = DICT[text];
  if (hit) return { text: hit, translated: true };
  const r = rule(text);
  return r ? { text: r, translated: true } : { text, translated: false };
}
