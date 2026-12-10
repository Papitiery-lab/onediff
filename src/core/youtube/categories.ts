// The six kinds of video 1DIFF sorts YouTube uploads into, judged from the title (and the description's start).
// Order of the checks matters: the first match wins, so an "announcement" is never filed as a guide.

export const CATEGORIES = ["competition", "replay", "analysis", "guide", "meta", "news"] as const;
export type Category = (typeof CATEGORIES)[number];
export const isCategory = (v: unknown): v is Category => typeof v === "string" && (CATEGORIES as readonly string[]).includes(v);

const RULES: [Category, RegExp][] = [
  // A tier list or a "meta" video stays meta even when it names a patch ("Tier list du patch 12.3").
  ["meta", /\b(?:tier[\s-]?lists?|s-?tier|m[ée]ta)\b/i],
  [
    "news",
    // News is what changed in the game: announcements, and patch notes or their analysis (Martin, 10/12).
    /\b(?:patch(?:es| ?notes?| ?analy[sz]e[sd]?| ?review)?|notes? de patch|changelog|mise [àa] jour|what changed|qu'est-ce qui change|announce(?:s|d|ment)?|annonce[sr]?|trailer|bande[- ]annonce|roadmap|feuille de route|release date|date de sortie|state of the game|dev(?:eloper)? (?:update|talk|q&a)|hotfix|season \d+ (?:start|launch|begins)|nouvelle saison|actualit[ée]s?|news|breaking|cinematic|cin[ée]matique)\b/i,
  ],
  [
    "competition",
    /\b(?:tournoi|tournament|finals?|grand final|semi-?finals?|quarter-?finals?|playoffs?|group stage|bracket|esl|gsl|iem|wcs|blast|ewc|esports world cup|lec|lck|lpl|lcs|lcp|worlds|msi|awc|arena world championship|cup|championship|championnat|red bull|king of the hill|nations cup|vs\.?|game \d|day \d|jour \d|match \d)\b/i,
  ],
  [
    "meta",
    /\b(?:tier[\s-]?list|m[ée]ta|patch(?: notes)?|balance|[ée]quilibrage|nerfs?|buffs?|best (?:comps?|builds?|classes|specs?|civs?|champions?|picks?|heroes|talents)|meilleurs? (?:comps?|builds?|classes|civs?|champions?|h[ée]ros|talents)|op (?:comps?|builds?|picks?)|s-?tier|theorycraft(?:ing)?|dominant|what changed|qu'est-ce qui change)\b/i,
  ],
  [
    "guide",
    /\b(?:guide|how to|tutorial|tutoriel|build orders?|tuto|learn|apprendre|beginner|d[ée]butant|tips?|conseils?|masterclass|fundamentals?|basics|bases|comment|coach(?:ing)?|climb(?:ing)?|improve|progress(?:er|ion)?|mistakes?|erreurs?|rotation|talents?|builds?|runes?|enchants?|gems?)\b/i,
  ],
  [
    "analysis",
    /\b(?:analy[sz]e[sd]?|analysis|breakdown|review|vod review|debrief(?:ing)?|explained|expliqu[ée]|d[ée]cryptage|d[ée]cortiquer|why|pourquoi|decisions?|d[ée]cisions?|mind ?games?|draft(?:s)? (?:analysis|review)|post[- ]?game)\b/i,
  ],
  [
    "replay",
    /\b(?:replays?|vod|gameplay|pov|full game|partie compl[eè]te|ranked game|solo ?q|soloq|high elo|rank 1|top ladder|challenger|grandmaster|conqueror|conqu[ée]rant|solo shuffle|blitz|\+\d{2}|keystone|timed|\d+v\d+)\b/i,
  ],
];

/** The category of a video, or undefined when nothing in its text points to one. */
export function categoryOf(title: string, description?: string): Category | undefined {
  for (const [cat, re] of RULES) if (re.test(title)) return cat;
  // The description only breaks a tie for titles that say nothing: a few words are enough.
  if (description) {
    const head = description.slice(0, 160);
    for (const [cat, re] of RULES) if (cat !== "competition" && re.test(head)) return cat;
  }
  return undefined;
}

/** Videos 1DIFF does not show: reactions, memes and compilations of funny moments. */
const NOISE = /\b(?:reaction|reacts?|reacting|r[ée]agit|r[ée]action|funny moments?|memes?|moments dr[oô]les|fails? compilation|#shorts?|clips? compilation|tik ?tok)\b/i;
export const isNoise = (title: string): boolean => NOISE.test(title);
