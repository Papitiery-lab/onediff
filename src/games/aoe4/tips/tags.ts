/**
 * Sorting of the content creators' tips (video-insights.json) for the civilization pages and the
 * "Les bases" page (Martin, 16/12). The extraction tagged a civilization on fewer than half of the
 * tips, though about 800 more name one in their text ("Jin contre la masse d'archers montés Rus").
 * These pure functions read the text again and add what the page groups by: the civilization
 * played, the civilization faced, the age, the unit families and the themes. Tags the extraction
 * gave are kept; the text only adds to them.
 */

export type Age = 1 | 2 | 3 | 4;
export type Theme = "economy" | "army" | "pressure" | "defense" | "map" | "build" | "siege" | "mistake";

export type TipSource = {
  id: string;
  video: string;
  link: string;
  topics: string[];
  civs: string[];
  vs: string[];
  fr: string;
  en?: string;
  level?: string | null;
};

export type Tip = {
  id: string;
  video: string;
  link: string;
  fr: string;
  en: string;
  /** Civilizations the tip is for (the player's side). */
  civs: string[];
  /** Civilizations the tip is about facing. */
  vs: string[];
  /** Ages the tip speaks about; empty = the whole game. */
  ages: Age[];
  /** Unit families named (UNIT_FAMILIES keys). */
  units: string[];
  themes: Theme[];
  level: "low" | "mid" | "high";
};

const L = "\\p{L}\\p{N}";
/** A word or phrase, with an optional plural, outside of a longer word (works with accents). */
const word = (src: string) => `(?<![${L}])(?:${src})(?![${L}])`;
const rx = (src: string) => new RegExp(word(src), "giu");

/** How videos name each civilization, in French and English (official names, short forms, plurals). */
export const CIV_ALIASES: Record<string, string> = {
  abbasid_dynasty: "abbass?ides?|abbasids?|abbasid dynasty|abba",
  ayyubids: "ayyoubides?|ayyubides?|ayyubids?",
  byzantines: "byzantin(?:e|s|es)?|byzantines?|byz|byzance",
  chinese: "chinois(?:e|es)?|chinese|chine|china",
  delhi_sultanate: "sultanat de d[ée]lhi|delhi sultanate|d[ée]lhi",
  order_of_the_dragon: "ordre du dragon|order of the dragon|ootd",
  english: "anglais(?:e|es)?|english",
  french: "français(?:e|es)?|francais(?:e|es)?|french",
  golden_horde: "horde d['’]or|golden horde",
  house_of_lancaster: "maison de lancastre|house of lancaster|lancastre|lancaster",
  holy_roman_empire: "saint[- ]empire(?: romain germanique)?|holy roman empire|hre",
  japanese: "japonais(?:e|es)?|japanese",
  jin_dynasty: "dynastie jin|jin dynasty|jin",
  jeanne_darc: "jeanne d['’]arc|jeanne|joan of arc|jd",
  knights_templar: "templiers?|templars?|knights templar|kt",
  macedonian_dynasty: "dynastie macédonienne|macédonien(?:ne|s|nes)?|macedonians?|macedonian dynasty",
  malians: "malien(?:ne|s|nes)?|malians?",
  mongols: "mongol(?:e|s|es)?",
  ottomans: "ottoman(?:e|s|es)?",
  rus: "rus['’]?|russes?|russians?",
  scots: "écossais(?:e|es)?|ecossais(?:e|es)?|scots|scottish",
  sengoku_daimyo: "daimy[ōo]s? sengoku|sengoku daimyo|sengoku",
  tughlaq_dynasty: "dynastie tughlaq|tughlaq dynasty|tughlaq",
  vikings: "vikings?",
  zhu_xis_legacy: "héritage de zhu xi|zhu xi['’]?s legacy|zhu xi|zhu",
};

/** Parent of each variant civilization, for "a French tip also helps Jeanne d'Arc". */
export const CIV_PARENT: Record<string, string> = {
  jeanne_darc: "french",
  order_of_the_dragon: "holy_roman_empire",
  zhu_xis_legacy: "chinese",
  ayyubids: "abbasid_dynasty",
  house_of_lancaster: "english",
  knights_templar: "french",
  golden_horde: "mongols",
  macedonian_dynasty: "byzantines",
  sengoku_daimyo: "japanese",
  tughlaq_dynasty: "delhi_sultanate",
};

/** Words just before a civilization that make it the opponent ("contre les Mongols", "vs Rus"). */
const VS_BEFORE = new RegExp(
  `(?:contre|face (?:à|a|aux?)|vs\\.?|versus|against|affronter|affronte|adversaire|opponent|ennemi|enemy|en face(?: de)?|sur un|chez|chez l['’]adversaire)(?:\\s|$)[^.,;:!?()]{0,40}$`,
  "iu",
);
/** "Les Mongols adverses", "Rus opponent": the opponent named after. */
const VS_AFTER = /^\s*(?:adverses?|ennemis?|opponents?|enemy|en face)/iu;

type Hit = { civ: string; index: number; end: number };

function civHits(text: string): Hit[] {
  const hits: Hit[] = [];
  for (const [civ, src] of Object.entries(CIV_ALIASES)) {
    for (const m of text.matchAll(rx(src))) {
      const s = m[0].toLowerCase();
      // "Jeanne" inside "Jeanne d'Arc - Chevalier" is the hero of the French variant either way;
      // "Rus" as a bare English word does not exist, "jd"/"kt"/"hre"/"byz"/"abba" are only short forms.
      if (civ === "french" && /^français/.test(s) && /jeanne/i.test(text.slice(Math.max(0, m.index - 20), m.index))) continue;
      hits.push({ civ, index: m.index, end: m.index + m[0].length });
    }
  }
  // "Dynastie Jin" also matches "Jin": keep the longest overlapping match.
  hits.sort((a, b) => a.index - b.index || b.end - a.end);
  return hits.filter((h, i) => !hits.slice(0, i).some((o) => o.index <= h.index && o.end >= h.end));
}

/**
 * Civilizations named in a tip, split between the side played and the side faced. "X contre Y":
 * X is played, Y faced. When the side played is already known, another civilization named
 * without a cue is the opponent ("Avec les Rus, quand les Mongols raident…"), and the parent or
 * variant of a known one is left out ("Zhu Xi reprend le concept chinois" is not a Chinese tip).
 */
export function civsInText(text: string, known: string[] = [], opponentByDefault = false): { civs: string[]; vs: string[] } {
  const civs = new Set<string>();
  const vs = new Set<string>();
  const family = (c: string) => CIV_PARENT[c] ?? c;
  const knownFamilies = new Set(known.map(family));
  for (const h of civHits(text)) {
    const before = text.slice(Math.max(0, h.index - 60), h.index);
    const after = text.slice(h.end, h.end + 20);
    const faced = VS_BEFORE.test(before) || VS_AFTER.test(after);
    if (known.includes(h.civ)) civs.add(h.civ);
    else if (faced) vs.add(h.civ);
    else if (known.length && (knownFamilies.has(family(h.civ)) || known.some((k) => family(k) === h.civ))) continue;
    else if (known.length || opponentByDefault) vs.add(h.civ);
    else civs.add(h.civ);
  }
  for (const c of civs) vs.delete(c);
  return { civs: [...civs], vs: [...vs] };
}

const AGE_PATTERNS: [Age, RegExp][] = [
  [1, rx("âge sombre|age sombre|dark age|âge i|age 1|début de partie|tout début|ouverture|opening|early game|dès le début|premières minutes|premiers villageois|first minutes")],
  [2, rx("féodal(?:e|es|aux)?|feodal|feudal|âge ii|age 2|âge 2")],
  [3, rx("âge des châteaux|age des chateaux|âge iii|age 3|âge 3|castle age|castle|château|chateau|châteaux")],
  [4, rx("impérial(?:e|es|aux)?|imperial|âge iv|age 4|âge 4|late game|fin de partie|lategame|très tard")],
];

/** Ages a tip speaks about, from its text in both languages; empty when it is about the whole game. */
export function agesInText(text: string): Age[] {
  return AGE_PATTERNS.filter(([, re]) => re.test(text)).map(([age]) => age);
}

/**
 * Unit families, the way videos speak ("piquiers", "MAA", "arcs longs"). A family, not every
 * official unit: a page groups tips by what players think in ("contre les archers montés").
 */
export const UNIT_FAMILIES: Record<string, { fr: string; en: string; re: string; icon: string }> = {
  spearman: { fr: "Lanciers et piquiers", en: "Spearmen", icon: "spearman-1", re: "lanciers?|piquiers?|piques?|spearm[ae]n|spears?|pikem[ae]n|limitanei|lanciers? lourds?" },
  archer: { fr: "Archers", en: "Archers", icon: "archer-2", re: "archers?(?! montés?| à cheval| de cavalerie| sur chameau| kipchak)|arcs? longs?|longbows?(?:m[ae]n)?|yumi|bogma[ðd]r" },
  crossbow: { fr: "Arbalétriers", en: "Crossbowmen", icon: "crossbowman-3", re: "arbalétriers?|arbaletriers?|crossbow(?:m[ae]n|s)?|xbows?|zhuge nu|chu ko nu" },
  maa: { fr: "Hommes d'armes et infanterie lourde", en: "Men-at-arms", icon: "man-at-arms-3", re: "hommes? d['’]armes|maa|men[- ]at[- ]arms|man[- ]at[- ]arms|femmes? d['’]armes|landsknecht|lansquenets?|samouraïs?(?! montés?)|samurai(?!s? mounted)|varangian|varègues?|zhanma|atgeirma[ðd]r|ghazi|serjeants?|sergents?|palace guard|garde du palais|infanterie lourde|heavy infantry" },
  horseman: { fr: "Cavalerie légère", en: "Light cavalry", icon: "horseman-2", re: "cavaliers?(?! noirs?| de jeanne)|horsem[ae]n|cavalerie légère|light cav(?:alry)?|ghulams?|hobelars?|desert raiders?|pilleurs? du désert|sofa|genitours?|jinetes?" },
  knight: { fr: "Chevaliers et cavalerie lourde", en: "Knights", icon: "knight-3", re: "chevaliers?|knights?(?! templar)|cavalerie lourde|heavy cav(?:alry)?|lancers|lanciers? de cavalerie|cataphract(?:aires?|s)?|keshiks?|kheshigs?|sipahis?|demi-?lancers?|pagodes? de fer|iron pagodas?|riddari|samouraïs? montés?|mounted samurai|templiers? frères?|templar brothers?|hospitaliers?|black riders?|cavaliers? noirs?" },
  horse_archer: { fr: "Archers montés", en: "Horse archers", icon: "horse-archer-3", re: "archers? montés?|archers? à cheval|archers? de cavalerie|horse archers?|mounted archers?|mangudaï|mangudai|kipchaks?|camel archers?|archers? sur chameau|torguud|kharash" },
  camel: { fr: "Chameaux", en: "Camels", icon: "camel-rider-3", re: "chameaux|chamelier|camels?|camel riders?|camel lancers?" },
  elephant: { fr: "Éléphants", en: "Elephants", icon: "war-elephant-3", re: "éléphants?|elephants?" },
  gunpowder: { fr: "Poudre à canon", en: "Gunpowder", icon: "handcannoneer-4", re: "escopettiers?|handcannon(?:eer)?s?|hand cannons?|grenadiers?|streltsy|janissaires?|janissar(?:y|ies)|poudre|gunpowder|ozutsu|arquebus(?:iers?)?|tireuses? d['’]élite" },
  siege: { fr: "Armes de siège", en: "Siege", icon: "mangonel-3", re: "mangonneaux|mangonneau|mangonels?|béliers?|beliers?|rams?|springalds?|espringales?|trébuchets?|trebuchets?|bombardes?|bombards?|canons?|cannons?|culverins?|couleuvrines?|ribaudequins?|ribauldequins?|nids? d['’]abeilles|nest of bees|tours? de siège|siege towers?|huihui|manjaniq|siège|siege" },
  religious: { fr: "Moines et reliques", en: "Monks and relics", icon: "monk-3", re: "moines?|monks?|imams?|prélats?|prelates?|érudits?|scholars?|chamans?|shamans?|prêtres?|priests?|derviches?|dervish(?:es)?|reliques?|relics?" },
  scout: { fr: "Éclaireurs", en: "Scouts", icon: "scout-1", re: "éclaireurs?|eclaireurs?|scouts?" },
  naval: { fr: "Navires", en: "Ships", icon: "galley-2", re: "navires?|ships?|galères?|galleys?|jonques?|junks?|boutres?|dhows?|bateaux|boats?|naval|carracks?|caraques?|dromons?|baochuan|hulks?|cogues?|cogs?" },
  trade: { fr: "Commerce", en: "Trade", icon: "trader-2", re: "marchands?|traders?|commerce|trade|caravanes?|caravans?" },
};
/** Icon of a unit family: its most common unit, from data.aoe4world (already used by the encyclopedia). */
export const unitFamilyIcon = (family: string) => `https://data.aoe4world.com/images/units/${UNIT_FAMILIES[family]?.icon}.png`;

const UNIT_RX = Object.fromEntries(Object.entries(UNIT_FAMILIES).map(([k, v]) => [k, rx(v.re)]));

/** Unit families named in a tip. */
export function unitsInText(text: string): string[] {
  return Object.keys(UNIT_RX).filter((k) => UNIT_RX[k].test(text));
}

/** The eight themes, as pages name them. */
export const THEME_LABEL: Record<Theme, { fr: string; en: string }> = {
  economy: { fr: "Économie", en: "Economy" },
  build: { fr: "Ouvertures et montées d'âge", en: "Openings and age-ups" },
  army: { fr: "Armée et combats", en: "Army and fights" },
  pressure: { fr: "Raids et pression", en: "Raids and pressure" },
  defense: { fr: "Défense", en: "Defense" },
  map: { fr: "Carte, éclairage et reliques", en: "Map, scouting and relics" },
  siege: { fr: "Siège", en: "Siege" },
  mistake: { fr: "Erreurs à éviter", en: "Mistakes to avoid" },
};

/**
 * The theme of "Les bases" that answers a weak point of the game analysis (a Top 3 priority or a
 * pro benchmark): "à travailler : économie" leads straight to the economy tips.
 */
export function themeForWeakPoint(key: string): Theme | null {
  if (/^(bank|idle|villagers\d*|v15|income10)$/.test(key)) return "economy";
  if (/^(raids|vLost20|cover)$/.test(key)) return "defense";
  if (/^(fights|choices|trade|army\d*|mounted\d*|firstArmy)$/.test(key)) return "army";
  if (/^(feudal|castle|imperial)$/.test(key)) return "build";
  if (key === "pressure") return "pressure";
  if (key === "reflex") return "map";
  return null;
}

/** Link to a theme of "Les bases". */
export const basicsHref = (theme: Theme) => `/aoe4/encyclopedie/conseils#theme-${theme}`;

/** The extraction's topics, grouped into the eight themes a page shows. */
const TOPIC_THEME: Record<string, Theme> = {
  economy: "economy",
  production: "economy",
  upgrades: "economy",
  counter: "army",
  composition: "army",
  micro: "army",
  raid: "pressure",
  timing: "pressure",
  defense: "defense",
  scouting: "map",
  map: "map",
  placement: "map",
  relics: "map",
  build: "build",
  siege: "siege",
  mistake: "mistake",
};

const THEME_WORDS: [Theme, RegExp][] = [
  ["economy", rx("villageois|villagers?|économie|economy|eco|ressources?|resources?|nourriture|food|bois|wood|or|gold|pierre|stone|fermes?|farms?|moulin|mill|camp de bûcherons|lumber|mines?|baies|berries|moutons?|sheep|cerfs?|deer|pêche|fishing|forums?|centres?-villes?|town cent(?:er|re)s?|tc")],
  ["army", rx("armée|army|unités?|units?|combat|fight|bataille|battle|contrer|counter|micro|composition|upgrades? militaires?|blacksmith|forge")],
  ["pressure", rx("raids?|raider|harcèle\\w*|harass\\w*|pression|pressure|attaque[rz]?|attack|agress\\w*|aggress\\w*|all-in|tower rush|timing")],
  ["defense", rx("défen\\w*|defen\\w*|tours?|towers?|murs?|walls?|palissades?|palisades?|donjons?|keeps?|garnison\\w*|garrison\\w*|outposts?|avant-postes?")],
  ["map", rx("cartes?|maps?|éclair(?:er|age)|scout(?:ing)?|placement|reliques?|relics?|sacrés?|sacred|positions?|vision|minimap|mini-carte")],
  ["build", rx("build order|build|ordre de construction|ouverture|opening|montée d['’]âge|age up|monument|landmark|repères?")],
  ["siege", rx("siège|siege|béliers?|rams?|mangonneaux|mangonels?|springalds?|espringales?|trébuchets?|trebuchets?|bombardes?|bombards?|canons?|cannons?")],
  ["mistake", rx("erreurs?|mistakes?|évite[rz]?|avoid|ne (?:pas|jamais)|never|don['’]t|piège|trap|oublie[rz]?|forget")],
];

/** Themes of a tip: the extraction's topics first, then words of the text when it gave none. */
export function themesOf(topics: string[], text: string): Theme[] {
  const out = new Set<Theme>(topics.map((t) => TOPIC_THEME[t]).filter((t): t is Theme => !!t));
  if (out.size === 0) for (const [theme, re] of THEME_WORDS) if (re.test(text)) out.add(theme);
  return [...out];
}

/** The civilization a tip's title opens on ("Templiers : …", "Avec les Rus, …"), if any. */
export function titleSubject(text: string): string | null {
  const head = text.replace(/^\s*(?:avec (?:les?|la|l['’])?|en|les?|la|l['’]|as|with(?: the)?|the)\s*/iu, "");
  for (const [civ, src] of Object.entries(CIV_ALIASES)) if (new RegExp(`^(?:${src})(?![${L}])`, "iu").test(head)) return civ;
  return null;
}

/** A title about beating a civilization: every civilization it names is the opponent. */
const COUNTER_TITLE = /^\s*(?:contrer|contre|punir|battre|face (?:à|a|aux?)|jouer contre|affronter|against|counter(?:ing)?|beat(?:ing)?|vs\.?)(?![\p{L}])/iu;

/** The first sentence of a tip (its title). */
export const titleOf = (text: string) => text.split(/(?<=[.!?])\s/u)[0];

/** One tip, sorted: what the extraction said plus what its text names. */
export function tagTip(src: TipSource): Tip {
  const title = titleOf(src.fr);
  // A tip the extraction left without any civilization keeps only what its title names: a
  // civilization given as an example further down ("un village chinois") does not make it a
  // Chinese tip, and a title listing three or more is a general list ("Civs conseillées pour
  // débuter"), left on "Les bases".
  if (!src.civs.length && !src.vs.length) {
    const named = COUNTER_TITLE.test(title) ? { civs: [], vs: civsInText(title).civs.concat(civsInText(title).vs) } : civsInText(title);
    const n = named.civs.length + named.vs.length;
    return base(src, n >= 3 ? [] : named.civs, n >= 3 ? [] : named.vs);
  }
  // The extraction often listed both sides of a matchup in `vs` ("Ottomans contre chevaliers":
  // vs [french, ottomans]). The civilization the title opens on is then the one played, unless
  // the extraction named it alone as the opponent ("Écossais en rush château : construire un
  // second TC" is about facing the Scots) or the title is about countering it.
  const subject = src.civs.length || COUNTER_TITLE.test(title) ? null : titleSubject(src.fr);
  // "Templiers contre Chine": a subject followed by "contre" is played even if tagged opponent.
  const subjectPlays = !!subject && (!(src.vs.length === 1 && src.vs[0] === subject) || /^[^.:]*?\s(?:contre|vs\.?|face (?:à|aux?)|against)\s/iu.test(title));
  // "Duo Anglais + Héritage de Zhu Xi": a team plan, every civilization of its title is played.
  const duo = !src.civs.length && /^\s*(?:duo|combo|team|équipe|2v2|3v3)\b/iu.test(title) ? civsInText(title).civs.concat(civsInText(title).vs) : [];
  const played = src.civs.length ? src.civs : duo.length ? duo : subjectPlays && subject ? [subject] : [];
  const named = civsInText(src.fr, played, src.vs.length > 0);
  return base(src, [...new Set([...played, ...named.civs])], [...new Set([...src.vs, ...named.vs])]);
}

function base(src: TipSource, civs: string[], vs: string[]): Tip {
  const text = `${src.fr} ${src.en ?? ""}`;
  vs = vs.filter((c) => !civs.includes(c));
  const level = src.level === "low" || src.level === "high" ? src.level : "mid";
  return {
    id: src.id,
    video: src.video,
    link: src.link,
    fr: src.fr,
    en: src.en ?? src.fr,
    civs,
    vs,
    ages: agesInText(text),
    units: unitsInText(text),
    themes: themesOf(src.topics, text),
    level,
  };
}
