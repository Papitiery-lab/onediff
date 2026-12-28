/**
 * "Which class should I play?" (Martin, 28/12): a questionnaire that weighs what the player cares about, then scores the 20 classes.
 *
 * Two kinds of numbers, never mixed up on screen:
 *  - OPINIONS: tier lists published by Dofus sites (source, date and game version in OPINION_SOURCES). They are opinions, not
 *    measurements, most were written before update 3.8, and they disagree. Each is turned into 5 (S) to 1 (D) and averaged.
 *  - ESTIMATES: 1DIFF's own reading of each class (difficulty, melee, how much the damage is felt, pace, role), from the class
 *    descriptions and the spells in our data. Martin may correct them.
 * A class that no tier list rates (Bellaphone, new in 3.8) is shown apart and never ranked.
 */

export const CLASSES = [
  "feca", "osamodas", "enutrof", "sram", "xelor", "ecaflip", "eniripsa", "iop", "cra", "sadida",
  "sacrieur", "pandawa", "roublard", "zobal", "steamer", "eliotrope", "huppermage", "ouginak", "forgelance", "bellaphone",
] as const;
export type ClassId = (typeof CLASSES)[number];

/** The ways to play a class: one list for the match, the builds, the gallery and the fight statistics (Martin, 27/12). */
export const MODES = ["mono", "bi", "multi", "inv", "ret", "pou", "tank", "support"] as const;
export type Mode = (typeof MODES)[number];

export const ELEMENTS = ["earth", "fire", "water", "air"] as const;
export type Element = (typeof ELEMENTS)[number];

/** What the player can care about; each gets a weight from the answers. */
export const DIMS = ["koli", "solo", "multi", "diff", "melee", "punch", "pace", "style", "duo"] as const;
export type Dim = (typeof DIMS)[number];
const OPINION: Dim[] = ["koli", "solo", "multi"];
export type Weights = Record<Dim, number>;

export type Tier = "S" | "A" | "B" | "C" | "D";
const POINTS: Record<Tier, number> = { S: 5, A: 4, B: 3, C: 2, D: 1 };

export type SourceKind = "koli" | "solo" | "multi";
export type OpinionSource = {
  id: string; kind: SourceKind; name: string; url: string;
  /** Date shown on the page (ISO) and the game version it says it covers, when it says one. */
  date: string; version: string | null;
  tiers: Partial<Record<Tier, ClassId[]>>;
};

const list = (s: string) => s.split(",").map((x) => x.trim()) as ClassId[];

/** Tier lists as read on 26-28/12/2026. Classes missing from a list were not rated by it. */
export const OPINION_SOURCES: OpinionSource[] = [
  {
    id: "g1", kind: "koli", name: "Guidactik, PvP 1v1", url: "https://guidactik.com/dofus/la-meilleure-classe-pvp-1v1-de-dofus-unity-tier-list/", date: "2026-02-17", version: "3.8",
    tiers: { S: list("sram,pandawa,osamodas,eniripsa,steamer"), A: list("sadida,cra,forgelance,sacrieur,roublard,eliotrope,huppermage"), B: list("ouginak,iop,zobal,feca,ecaflip"), C: list("xelor,enutrof") },
  },
  {
    id: "s1", kind: "koli", name: "Solwaris, PvP 1v1", url: "https://solwaris.com/blog/dofus-class-tier-list", date: "2026-12-23", version: "avant 3.8",
    tiers: { S: list("sram,cra,osamodas,pandawa,roublard"), A: list("sadida,eliotrope,huppermage,steamer,ouginak"), B: list("iop,ecaflip,sacrieur,forgelance,zobal,xelor,eniripsa"), C: list("enutrof,feca") },
  },
  {
    id: "w3", kind: "koli", name: "World of Geek, PvP 3v3", url: "https://worldofgeek.fr/tierlist-dofus-3-5-classement-classes/", date: "2026-03-09", version: "3.5",
    tiers: { S: list("ecaflip,forgelance,iop"), A: list("eniripsa,eliotrope,pandawa,sadida,zobal,sacrieur"), B: list("enutrof,huppermage,feca,steamer,xelor,osamodas,sram"), C: list("cra,roublard"), D: list("ouginak") },
  },
  {
    id: "s3", kind: "koli", name: "Solwaris, PvP 3v3", url: "https://solwaris.com/blog/dofus-class-tier-list", date: "2026-12-23", version: "avant 3.6",
    tiers: { A: list("eniripsa,sadida,forgelance,sacrieur,pandawa,zobal,iop,xelor,steamer,ecaflip,osamodas,feca,eliotrope"), B: list("huppermage"), C: list("cra,enutrof,sram,ouginak,roublard") },
  },
  {
    id: "wp", kind: "solo", name: "World of Geek, PvM monocompte", url: "https://worldofgeek.fr/tierlist-dofus-3-5-classement-classes/", date: "2026-03-09", version: "3.5",
    tiers: { S: list("steamer,eliotrope,osamodas"), A: list("sacrieur,ecaflip,sadida,huppermage,pandawa"), B: list("enutrof,iop,zobal,feca"), C: list("eniripsa,xelor"), D: list("ouginak,cra,roublard,sram") },
  },
  {
    id: "bp", kind: "solo", name: "Breakflip, monocompte", url: "https://www.breakflip.com/actualites/dofus/tier-list-des-classes-sur-dofus-3-quelles-sont-les-meilleures-classes-a-jouer-en-monocompte-64339", date: "2024-11-27", version: "lancement de Dofus 3",
    tiers: { S: list("cra,huppermage,pandawa,feca"), A: list("enutrof,eniripsa,sadida,sacrieur,steamer,sram"), B: list("iop,xelor,ouginak,ecaflip,eliotrope"), C: list("zobal,osamodas,roublard") },
  },
  {
    id: "gp", kind: "solo", name: "Guidactik, PvM monocompte", url: "https://guidactik.com/dofus/la-meilleure-classe-pvm-monocompte-de-dofus-unity-tier-list/", date: "2026-02-17", version: "3.3",
    tiers: { S: list("steamer,eliotrope,feca,osamodas"), A: list("sacrieur,ecaflip,sadida,huppermage,pandawa,cra"), B: list("enutrof,iop,zobal,forgelance,eniripsa,sram"), C: list("xelor,roublard,ouginak") },
  },
  {
    id: "gm", kind: "multi", name: "Guidactik, PvM multicompte", url: "https://guidactik.com/dofus/la-meilleure-classe-pvm-multicompte-de-dofus-unity-tier-list/", date: "2026-02-17", version: "3.3",
    tiers: { S: list("steamer,eliotrope,pandawa,osamodas,feca"), A: list("zobal,ecaflip,sacrieur,huppermage,roublard,eniripsa"), B: list("enutrof,iop,forgelance,sadida,cra"), C: list("xelor,ouginak,sram") },
  },
];

/** The tier a source gives a class, or undefined when it does not rate it. */
export function tierOf(src: OpinionSource, c: ClassId): Tier | undefined {
  return (Object.keys(src.tiers) as Tier[]).find((t) => src.tiers[t]?.includes(c));
}

/** Average of the opinions of one kind (5 = S ... 1 = D) and how many sources rate the class; null when none does. */
export function opinion(c: ClassId, kind: SourceKind): { score: number; n: number; of: number } | null {
  const srcs = OPINION_SOURCES.filter((s) => s.kind === kind);
  const pts = srcs.flatMap((s) => { const t = tierOf(s, c); return t ? [POINTS[t]] : []; });
  return pts.length ? { score: pts.reduce((a, b) => a + b, 0) / pts.length, n: pts.length, of: srcs.length } : null;
}

export type Role = "front" | "dps" | "support";
export type Estimate = {
  /** 1 simple, 2 medium, 3 technical. */
  cx: 1 | 2 | 3;
  /** How much it fights in melee, 1 to 5. */
  melee: number;
  /** How much the damage is felt (big hits), 1 to 5. */
  punch: number;
  /** How fast the class gets going, 1 (slow) to 5. */
  pace: number;
  role: Role;
  /** Ways to play it, the first being the usual one. */
  modes: Mode[];
};
/** 1DIFF's reading of each class (estimates, not measurements). */
export const ESTIMATES: Record<ClassId, Estimate> = {
  feca: { cx: 1, melee: 1, punch: 1, pace: 2, role: "front", modes: ["tank", "support"] },
  osamodas: { cx: 1, melee: 2, punch: 3, pace: 2, role: "front", modes: ["inv", "support"] },
  enutrof: { cx: 2, melee: 1, punch: 2, pace: 2, role: "dps", modes: ["ret", "bi"] },
  sram: { cx: 3, melee: 4, punch: 5, pace: 4, role: "dps", modes: ["mono", "pou"] },
  xelor: { cx: 3, melee: 2, punch: 3, pace: 3, role: "dps", modes: ["ret", "bi"] },
  ecaflip: { cx: 2, melee: 5, punch: 5, pace: 4, role: "dps", modes: ["mono", "bi"] },
  eniripsa: { cx: 1, melee: 1, punch: 1, pace: 3, role: "support", modes: ["support", "tank"] },
  iop: { cx: 1, melee: 5, punch: 5, pace: 5, role: "front", modes: ["mono", "bi"] },
  cra: { cx: 1, melee: 1, punch: 4, pace: 4, role: "dps", modes: ["mono", "bi"] },
  sadida: { cx: 2, melee: 1, punch: 2, pace: 1, role: "front", modes: ["inv", "tank"] },
  sacrieur: { cx: 2, melee: 5, punch: 4, pace: 3, role: "front", modes: ["tank", "mono"] },
  pandawa: { cx: 2, melee: 3, punch: 2, pace: 4, role: "front", modes: ["pou", "tank"] },
  roublard: { cx: 3, melee: 2, punch: 4, pace: 3, role: "dps", modes: ["pou", "bi"] },
  zobal: { cx: 1, melee: 4, punch: 3, pace: 3, role: "front", modes: ["bi", "multi"] },
  steamer: { cx: 3, melee: 1, punch: 2, pace: 3, role: "dps", modes: ["pou", "inv"] },
  eliotrope: { cx: 3, melee: 2, punch: 3, pace: 3, role: "dps", modes: ["bi", "multi"] },
  huppermage: { cx: 2, melee: 1, punch: 3, pace: 3, role: "dps", modes: ["multi", "bi"] },
  ouginak: { cx: 1, melee: 5, punch: 4, pace: 4, role: "front", modes: ["mono", "tank"] },
  forgelance: { cx: 2, melee: 4, punch: 4, pace: 3, role: "front", modes: ["tank", "bi"] },
  bellaphone: { cx: 2, melee: 4, punch: 2, pace: 3, role: "support", modes: ["support", "tank"] },
};

/** Elements a site recommends for playing the class alone (next-stage, 19/03/2026, update 24/09/2026; game version not stated). Only the classes it covers. */
export const SOLO_ELEMENTS: Partial<Record<ClassId, Element[]>> = {
  sacrieur: ["water", "earth"], iop: ["earth", "water", "air"], ouginak: ["water"], forgelance: ["fire", "water"],
  pandawa: ["water", "air"], ecaflip: ["air", "water"], sram: ["earth", "air"],
};
export const ELEMENTS_SOURCE = { name: "next-stage, classes Dofus", url: "https://www.next-stage.fr/2026/03/classes-dofus-guide-complet-tier-list-bien-choisir.html", date: "2026-03-19" };

export type Partner = "none" | "heal" | "tank" | "dps";
/** How well a class goes with a partner's role, 1 to 5 (1DIFF's reasoning: nobody has published duo data). */
const DUO: Record<Exclude<Partner, "none">, Record<Role, number>> = {
  heal: { front: 5, dps: 4, support: 2 },
  tank: { front: 2, dps: 5, support: 4 },
  dps: { front: 5, dps: 2, support: 4 },
};

/** How the player's accepted difficulty (1 simple ... 3 technical) fits a class's difficulty. */
export function difficultyFit(cx: number, target: number): number {
  if (cx === target) return 5;
  return cx < target ? 4 - (target - cx - 1) : Math.max(1, 5 - 2 * (cx - target));
}

export type Effect = {
  w?: Partial<Weights>; mode?: Partial<Record<Mode, number>>; level?: 1 | 2 | 3;
  /** +1 melee wanted, -1 distance wanted. */
  melee?: 1 | -1; partner?: Partner; accounts?: 1 | 2 | 4;
  /** Wants one element only (the budget question): shows the elements a site recommends. */
  oneElement?: boolean;
};
export type Question = { id: string; answers: Effect[] };

/** The 20 questions; texts are in messages (DofusClassMatch.q_<id> and q_<id>_<n>). */
export const QUESTIONS: Question[] = [
  { id: "experience", answers: [{ level: 1, w: { diff: 2 } }, { level: 2, w: { diff: 1 } }, { level: 3 }, { level: 3, w: { koli: 1 } }] },
  { id: "goal", answers: [{ w: { koli: 4 } }, { w: { solo: 4 } }, { w: { koli: 2, solo: 2 } }, { w: { multi: 2, duo: 2 } }] },
  { id: "accounts", answers: [{ accounts: 1, w: { solo: 2 } }, { accounts: 1, w: { solo: 1, multi: 1 } }, { accounts: 2, w: { multi: 3 } }, { accounts: 4, w: { multi: 4 } }] },
  { id: "format", answers: [{ w: { koli: 1 } }, { w: { koli: 1, duo: 1 } }, { w: { koli: 1, multi: 1 } }, { w: { koli: 2 } }] },
  { id: "company", answers: [{ w: { solo: 2 } }, { w: { solo: 1, duo: 1 } }, { w: { duo: 3 } }, { w: { multi: 1, duo: 2 } }] },
  { id: "fightStyle", answers: [{ melee: 1, w: { melee: 3 } }, { melee: 1, w: { melee: 1 } }, { melee: -1, w: { melee: 2 } }, {}] },
  { id: "feelDamage", answers: [{ w: { punch: 4 } }, { w: { punch: 2 } }, { w: { punch: 1 } }, { w: { punch: 3, melee: 1 } }] },
  { id: "pace", answers: [{ w: { pace: 4 } }, { w: { pace: 2 } }, { w: { pace: 1 } }, {}] },
  { id: "complexity", answers: [{ level: 1, w: { diff: 3 } }, { level: 2, w: { diff: 2 } }, { level: 3, w: { diff: 1 } }, { level: 3 }] },
  { id: "budget", answers: [{ oneElement: true }, { oneElement: true }, {}, {}] },
  { id: "hurt", answers: [{ mode: { ret: 3 }, w: { style: 3 } }, { mode: { pou: 3 }, w: { style: 3 } }, { mode: { inv: 3 }, w: { style: 3 } }, { mode: { tank: 3 }, w: { style: 3 } }] },
  { id: "elements", answers: [{ mode: { mono: 3 }, w: { style: 2 } }, { mode: { bi: 3 }, w: { style: 2 } }, { mode: { multi: 3 }, w: { style: 2 } }, { mode: { support: 3 }, w: { style: 2 } }] },
  { id: "risk", answers: [{ w: { punch: 2, pace: 1 } }, { w: { solo: 1 } }, { w: { diff: 1 } }, {}] },
  { id: "farm", answers: [{ w: { solo: 3 } }, { w: { solo: 2 } }, { w: { solo: 1 } }, {}] },
  { id: "dungeons", answers: [{ w: { solo: 2, melee: 1 } }, { w: { solo: 2 } }, { w: { solo: 1, multi: 1 } }, {}] },
  { id: "defense", answers: [{ mode: { tank: 2 }, w: { style: 1 } }, { mode: { inv: 2 }, w: { style: 1 } }, { w: { punch: 2 } }, { w: { pace: 2 } }] },
  { id: "time", answers: [{ level: 1, w: { diff: 2 } }, { w: { diff: 1 } }, { level: 3 }, { level: 3, w: { koli: 1 } }] },
  { id: "partner", answers: [{ partner: "none" }, { partner: "heal", w: { duo: 3 } }, { partner: "tank", w: { duo: 3 } }, { partner: "dps", w: { duo: 3 } }] },
  { id: "regret", answers: [{ w: { solo: 3 } }, { w: { punch: 3 } }, { w: { diff: 3 } }, { w: { duo: 2, koli: 1 } }] },
  { id: "sure", answers: [{ w: { solo: 1, koli: 1 } }, { w: { koli: 1 } }, { w: { solo: 1 } }, {}] },
];

export type Answers = Record<string, number>;
export type Profile = { weights: Weights; level: number; pref: -1 | 0 | 1; partner: Partner; accounts: 1 | 2 | 4; oneElement: boolean; mode: Record<Mode, number> };

const ZERO_WEIGHTS = (): Weights => ({ koli: 0, solo: 0, multi: 0, diff: 0, melee: 0, punch: 0, pace: 0, style: 0, duo: 0 });

/** What the answers say about the player. A player who answered nothing still gets a sensible default. */
export function profileOf(a: Answers): Profile {
  const p: Profile = { weights: { ...ZERO_WEIGHTS(), koli: 1, solo: 1 }, level: 2, pref: 0, partner: "none", accounts: 1, oneElement: false, mode: Object.fromEntries(MODES.map((m) => [m, 0])) as Record<Mode, number> };
  for (const q of QUESTIONS) {
    const e = q.answers[a[q.id]];
    if (!e) continue;
    for (const d of DIMS) p.weights[d] += e.w?.[d] ?? 0;
    for (const m of MODES) p.mode[m] += e.mode?.[m] ?? 0;
    if (e.level) p.level = e.level;
    if (e.melee) p.pref = e.melee;
    if (e.partner) p.partner = e.partner;
    if (e.accounts) p.accounts = e.accounts;
    if (e.oneElement) p.oneElement = true;
  }
  // What the player says about themselves counts more than the published opinions, which all agree on the same few classes.
  for (const d of DIMS) p.weights[d] *= OPINION.includes(d) ? 0.6 : 2.2;
  // A player alone with several accounts leans on the multi-account opinions, the duo only counts with a partner.
  if (p.partner === "none") p.weights.duo = 0;
  return p;
}

/** The weights as shares of 100 (what the player sees and can change). */
export function shares(w: Weights): Weights {
  const total = DIMS.reduce((s, d) => s + w[d], 0) || 1;
  const out = ZERO_WEIGHTS();
  let used = 0;
  const order = [...DIMS].sort((x, y) => w[y] - w[x]);
  for (const d of order) { out[d] = Math.round((100 * w[d]) / total); used += out[d]; }
  out[order[0]] += 100 - used;
  return out;
}

export type Scored = {
  cls: ClassId;
  /** 0 to 5. */
  score: number;
  /** Criteria that lifted the class the most, best first. */
  why: Dim[];
  /** Detail per criterion, 0 to 5, null when nothing rates the class on it. */
  detail: Record<Dim, number | null>;
  /** How many opinions the class has out of all of them. */
  opinions: { n: number; of: number };
  mode: Mode;
};

/** How well the ways to play a class (the first counts fully, the second 60 %) match what the player likes, 1 to 5; null when no answer says. */
function styleFit(c: ClassId, p: Pick<Profile, "mode">): number | null {
  const total = MODES.reduce((s, m) => s + p.mode[m], 0);
  if (!total) return null;
  const [a, b] = ESTIMATES[c].modes;
  const share = (p.mode[a] + 0.6 * (b ? p.mode[b] : 0)) / total;
  return Math.min(5, 1 + 6 * share);
}

const dimScore = (c: ClassId, d: Dim, p: Profile): number | null => {
  const e = ESTIMATES[c];
  switch (d) {
    case "koli": return opinion(c, "koli")?.score ?? null;
    case "solo": return opinion(c, "solo")?.score ?? null;
    case "multi": return opinion(c, "multi")?.score ?? null;
    case "diff": return difficultyFit(e.cx, p.level);
    case "melee": return p.pref < 0 ? 6 - e.melee : e.melee;
    case "punch": return e.punch;
    case "pace": return e.pace;
    case "style": return styleFit(c, p);
    case "duo": return p.partner === "none" ? null : DUO[p.partner][e.role];
  }
};

/** The usual way to play a class that fits the player's answers best. */
export function bestMode(c: ClassId, p: Pick<Profile, "mode">): Mode {
  const modes = ESTIMATES[c].modes;
  return modes.reduce((best, m) => (p.mode[m] > p.mode[best] ? m : best), modes[0]);
}

/** True when no tier list rates the class (Bellaphone): never ranked. */
export const isUnrated = (c: ClassId) => !(["koli", "solo", "multi"] as const).some((k) => opinion(c, k));

/** The 20 classes scored for a player, best first, with the unrated ones apart. */
export function matchClasses(weights: Weights, p: Omit<Profile, "weights">): { ranked: Scored[]; unrated: ClassId[] } {
  const prof = { ...p, weights };
  const ranked: Scored[] = [];
  const unrated: ClassId[] = [];
  const rated = CLASSES.filter((c) => !isUnrated(c));
  unrated.push(...CLASSES.filter(isUnrated));
  const raw = new Map(rated.map((c) => [c, Object.fromEntries(DIMS.map((d) => [d, dimScore(c, d, prof)])) as Record<Dim, number | null>]));
  // Each criterion is compared between classes (distance from the average, in spreads) so that a criterion on which all classes are
  // alike does not decide, and one that tells them apart does; the result is brought back to 0-5 for reading.
  const norm = (d: Dim, v: number) => {
    const vals = rated.map((c) => raw.get(c)![d]).filter((x): x is number => x !== null);
    const mean = vals.reduce((a, b) => a + b, 0) / vals.length;
    const sd = Math.sqrt(vals.reduce((a, b) => a + (b - mean) ** 2, 0) / vals.length) || 1;
    return 3 + Math.max(-2, Math.min(2, (v - mean) / sd));
  };
  for (const c of rated) {
    const detail = raw.get(c)!;
    let sum = 0;
    let wsum = 0;
    const gain: [Dim, number][] = [];
    for (const d of DIMS) {
      const v = detail[d];
      if (v === null || weights[d] <= 0) continue;
      const n = norm(d, v);
      sum += weights[d] * n;
      wsum += weights[d];
      gain.push([d, weights[d] * (n - 3)]);
    }
    const score = wsum ? sum / wsum : 0;
    // How many of the tier lists rate this class (each list once, whatever its kind).
    const n = OPINION_SOURCES.filter((src) => tierOf(src, c)).length;
    ranked.push({
      cls: c, score: Math.round(score * 100) / 100, detail, opinions: { n, of: OPINION_SOURCES.length },
      why: gain.filter(([, g]) => g > 0).sort((x, y) => y[1] - x[1]).slice(0, 3).map(([d]) => d), mode: bestMode(c, p),
    });
  }
  ranked.sort((a, b) => b.score - a.score || a.cls.localeCompare(b.cls));
  return { ranked, unrated };
}

/** Weights of the match for a player who accounts for several accounts: the multi-account opinions take over from the solo ones. */
export function effectiveWeights(p: Profile): Weights {
  const w = { ...p.weights };
  if (p.accounts >= 2) { w.multi += w.solo; w.solo = Math.round(w.solo / 2); }
  return w;
}
