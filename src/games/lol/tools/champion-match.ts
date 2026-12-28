// "Which role and champion should I play?" for League of Legends, all in the browser.
//
// Two layers, cumulated like Martin asked:
//  1. the role (Top, Jungle, Mid, Bot, Support): each role question gives points to roles;
//  2. the champion of that role: the player's wishes are compared with each champion's traits.
//
// Where every number comes from (shown on screen, never mixed up):
//  - "riot": the difficulty (1 to 10) and the damage / toughness marks (0 to 10) Riot publishes in Data Dragon.
//  - "mesuré": win rate and games of the champion in that role in 1DIFF's own ranked sample (only when the tier list has data).
//  - "estimé": everything else (lanes, melee or ranged, burst, mobility, team help) is a 1DIFF reading of the champion.

export const ROLES = ["TOP", "JUNGLE", "MIDDLE", "BOTTOM", "UTILITY"] as const;
export type Role = (typeof ROLES)[number];
export type Source = "riot" | "mesure" | "estime";

/** Compact lanes, most played first: T top, J jungle, M mid, B bot, S support. Estimates of 1DIFF, replaced by the measured roles when there are enough games. */
const LANE_CODE: Record<string, Role> = { T: "TOP", J: "JUNGLE", M: "MIDDLE", B: "BOTTOM", S: "UTILITY" };
const LANES_RAW =
  "Aatrox T;Ahri M;Akali MT;Akshan MB;Alistar S;Ambessa T;Amumu JS;Anivia M;Annie MS;Aphelios B;Ashe BS;AurelionSol M;Aurora MT;Azir M;Bard S;Belveth J;Blitzcrank S;Brand SMJ;Braum S;Briar J;Caitlyn B;Camille T;Cassiopeia MT;Chogath TM;Corki MB;Darius T;Diana JM;DrMundo TJ;Draven B;Ekko JM;Elise J;Evelynn J;Ezreal B;Fiddlesticks J;Fiora T;Fizz M;Galio MS;Gangplank T;Garen T;Gnar T;Gragas JT;Graves J;Gwen TJ;Hecarim J;Heimerdinger TMS;Hwei M;Illaoi T;Irelia TM;Ivern J;Janna S;JarvanIV J;Jax TJ;Jayce TM;Jhin B;Jinx B;KSante T;Kaisa B;Kalista B;Karma SM;Karthus JBM;Kassadin M;Katarina M;Kayle T;Kayn J;Kennen T;Khazix J;Kindred J;Kled T;KogMaw B;Leblanc M;LeeSin J;Leona S;Lillia J;Lissandra M;Locke TJ;Lucian BM;Lulu S;Lux SM;Malphite TS;Malzahar M;Maokai SJT;MasterYi J;Mel MS;Milio S;MissFortune B;MonkeyKing TJ;Mordekaiser T;Morgana SM;Naafiri JM;Nami S;Nasus T;Nautilus S;Neeko MS;Nidalee J;Nilah B;Nocturne J;Nunu J;Olaf JT;Orianna M;Ornn T;Pantheon ST;Poppy TJ;Pyke S;Qiyana MJ;Quinn T;Rakan S;Rammus J;RekSai J;Rell S;Renata S;Renekton T;Rengar JT;Riven T;Rumble T;Ryze MT;Samira B;Sejuani J;Senna SB;Seraphine SBM;Sett T;Shaco J;Shen T;Shyvana J;Singed T;Sion T;Sivir B;Skarner J;Smolder B;Sona S;Soraka S;Swain MS;Sylas MJ;Syndra M;TahmKench ST;Taliyah JM;Talon JM;Taric S;Teemo T;Thresh S;Tristana B;Trundle JT;Tryndamere T;TwistedFate M;Twitch BJ;Udyr J;Urgot T;Varus B;Vayne BT;Veigar M;Velkoz SM;Vex M;Vi J;Viego J;Viktor M;Vladimir MT;Volibear JT;Warwick J;Xayah B;Xerath SM;XinZhao J;Yasuo MTB;Yone MT;Yorick T;Yunara B;Yuumi S;Zaahen T;Zac J;Zed M;Zeri B;Ziggs BM;Zilean S;Zoe M;Zyra S";
export const LANES: Record<string, Role[]> = Object.fromEntries(
  LANES_RAW.split(";").map((s) => {
    const [id, codes] = s.split(" ");
    return [id, [...codes].map((c) => LANE_CODE[c])];
  }),
);

const set = (s: string) => new Set(s.split(" "));
/** Melee although Riot tags them Mage or Support. */
const MELEE_EXTRA = set("Gragas Mordekaiser Chogath Galio Malphite Nunu Rumble Ekko Elise Evelynn Fizz Kassadin Lillia Zac Rakan Singed Sylas Katarina Akali Qiyana Diana Leblanc");
/** Ranged although Riot tags them Fighter, Tank or Assassin. */
const RANGED_EXTRA = set("Thresh Blitzcrank Jayce Kayle Quinn Teemo Kennen Nidalee Kindred Gwen");
/** Champions whose whole game is a short, heavy burst of damage. */
const BURST = set("Akali Ahri Annie Brand Diana Ekko Elise Evelynn Fizz Kassadin Katarina Khazix Leblanc Lux Naafiri Nidalee Pantheon Pyke Qiyana Rengar Syndra Shaco Sylas Talon Veigar Vex Zed Zoe Xerath Ziggs Velkoz Draven Samira Fiora Camille Kayn Vi");
/** Champions built on dashes, blinks or very high move speed. */
const MOBILE = set("Akali Ahri Akshan Ambessa Azir Belveth Camille Diana Ekko Ezreal Fiora Fizz Gnar Gwen Hecarim Irelia Jax Jayce Kaisa Kassadin Katarina Kayn Khazix Leblanc LeeSin Lucian MasterYi Naafiri Nidalee Nilah Pantheon Pyke Qiyana Rakan Renekton Rengar Riven Samira Sylas Talon Tristana Tryndamere Vayne Vi Viego MonkeyKing Yasuo Yone Zed Zeri Shaco Graves Kled Twitch Sett Yunara Corki Gragas");
/** Riot gives 0 to the newest champions: these difficulties are 1DIFF estimates. */
const DIFFICULTY_FALLBACK: Record<string, number> = { Akshan: 8, Rell: 6, Seraphine: 5, Vex: 4 };

export type RawChampion = { id: string; key: string; tags: string[]; info: { attack: number; defense: number; magic: number; difficulty: number } };

export type Traits = {
  id: string;
  key: number;
  lanes: Role[];
  /** 1 (easy) to 5 (hard). */
  diff: number;
  diffSource: Source;
  melee: boolean;
  burst: boolean;
  mobile: boolean;
  kind: "ad" | "ap" | "mixed";
  /** 0 to 1. */
  tank: number;
  utility: number;
};

export function traitsOf(c: RawChampion): Traits {
  const tags = new Set(c.tags);
  const { attack, defense, magic, difficulty } = c.info;
  const known = attack + defense + magic > 0;
  const rangedTag = tags.has("Marksman") || tags.has("Mage") || (tags.has("Support") && !tags.has("Tank") && !tags.has("Fighter") && !tags.has("Assassin"));
  const melee = MELEE_EXTRA.has(c.id) || (!RANGED_EXTRA.has(c.id) && !rangedTag);
  const ad = known ? attack : tags.has("Mage") ? 2 : 7;
  const ap = known ? magic : tags.has("Mage") ? 8 : 2;
  const diff10 = difficulty > 0 ? difficulty : DIFFICULTY_FALLBACK[c.id] ?? 5;
  const tank = known ? defense / 10 : tags.has("Tank") ? 0.8 : tags.has("Fighter") ? 0.5 : 0.2;
  const utility = Math.min(1, (tags.has("Support") ? 0.7 : 0) + (tags.has("Tank") ? 0.5 : 0) + (tags.has("Mage") ? 0.25 : 0) + (tags.has("Fighter") ? 0.1 : 0));
  return {
    id: c.id,
    key: Number(c.key),
    lanes: LANES[c.id] ?? [],
    diff: Math.max(1, Math.min(5, Math.ceil(diff10 / 2))),
    diffSource: difficulty > 0 ? "riot" : "estime",
    melee,
    burst: BURST.has(c.id),
    mobile: MOBILE.has(c.id),
    kind: Math.abs(ad - ap) <= 1 ? "mixed" : ad > ap ? "ad" : "ap",
    tank,
    utility,
  };
}

// ---------------------------------------------------------------- questions

export type Question = {
  id: string;
  /** Four answers. `roles` gives points to the five roles (top, jungle, mid, bot, support); `want` sets a wish for the champion. */
  answers: { roles?: [number, number, number, number, number]; want?: Partial<Wants> }[];
};

export type Wants = {
  /** Wanted difficulty, 1 to 5. */
  diff: number;
  /** 1 melee, 0 ranged, 0.5 either. */
  melee: number;
  /** 1 short heavy bursts, 0 steady damage. */
  burst: number;
  /** 1 loves dashes, 0 does not care. */
  mobile: number;
  /** 1 physical, 0 magic, 0.5 both are fine. */
  ad: number;
  /** 0 to 1: how sturdy the champion should be. */
  tank: number;
  /** 0 to 1: how much it helps the team (crowd control, shields, engage). */
  utility: number;
};

const r = (...p: number[]) => p as [number, number, number, number, number];

export const QUESTIONS: Question[] = [
  // Role layer
  { id: "alone", answers: [
    { roles: r(3, 0, 1, 0, 0) },
    { roles: r(0, 2, 0, 0, 3) },
    { roles: r(1, 0, 3, 0, 0) },
    { roles: r(0, 0, 0, 3, 1) },
  ] },
  { id: "map", answers: [
    { roles: r(3, 0, 0, 1, 0) },
    { roles: r(0, 3, 1, 0, 1) },
    { roles: r(0, 1, 3, 0, 1) },
    { roles: r(0, 0, 0, 3, 2) },
  ] },
  { id: "help", answers: [
    { roles: r(1, 1, 1, 2, 0) },
    { roles: r(0, 2, 1, 0, 2) },
    { roles: r(0, 1, 0, 0, 4) },
    { roles: r(2, 0, 2, 1, 0) },
  ] },
  { id: "vision", answers: [
    { roles: r(2, 0, 2, 2, 0) },
    { roles: r(0, 3, 1, 0, 1) },
    { roles: r(0, 1, 0, 0, 3) },
    { roles: r(0, 0, 1, 1, 2) },
  ] },
  { id: "duo", answers: [
    { roles: r(2, 1, 2, 0, 0) },
    { roles: r(0, 1, 0, 3, 3) },
    { roles: r(0, 3, 2, 0, 0) },
    { roles: r(1, 1, 1, 1, 1) },
  ] },
  { id: "carry", answers: [
    { roles: r(2, 2, 2, 2, 0) },
    { roles: r(1, 0, 1, 3, 0) },
    { roles: r(2, 1, 0, 0, 3) },
    { roles: r(0, 3, 2, 0, 1) },
  ] },
  // Champion layer
  { id: "complexity", answers: [
    { want: { diff: 1.5 } },
    { want: { diff: 2.5 } },
    { want: { diff: 3.5 } },
    { want: { diff: 5 } },
  ] },
  { id: "range", answers: [
    { want: { melee: 1 } },
    { want: { melee: 0 } },
    { want: { melee: 0.5 } },
    { want: { melee: 0.5 } },
  ] },
  { id: "damage", answers: [
    { want: { ad: 1 } },
    { want: { ad: 0 } },
    { want: { ad: 0.5, tank: 0.8 } },
    { want: { ad: 0.5 } },
  ] },
  { id: "pace", answers: [
    { want: { burst: 1 } },
    { want: { burst: 0 } },
    { want: { burst: 0.4 } },
    { want: { burst: 0.5 } },
  ] },
  { id: "mobility", answers: [
    { want: { mobile: 1 } },
    { want: { mobile: 0.5 } },
    { want: { mobile: 0 } },
    { want: { mobile: 0.5 } },
  ] },
  { id: "tank", answers: [
    { want: { tank: 1 } },
    { want: { tank: 0.6 } },
    { want: { tank: 0.3 } },
    { want: { tank: 0 } },
  ] },
  { id: "utility", answers: [
    { want: { utility: 1 } },
    { want: { utility: 0.6 } },
    { want: { utility: 0.3 } },
    { want: { utility: 0 } },
  ] },
  { id: "reroll", answers: [
    { want: {} },
    { want: {} },
    { want: {} },
    { want: {} },
  ] },
];

export type Answers = Record<string, number>;

export function rolesOf(a: Answers): Record<Role, number> {
  const pts = Object.fromEntries(ROLES.map((x) => [x, 0])) as Record<Role, number>;
  let max = 0;
  for (const q of QUESTIONS) {
    const pick = a[q.id];
    const roles = pick === undefined ? undefined : q.answers[pick]?.roles;
    if (!roles) continue;
    ROLES.forEach((role, i) => { pts[role] += roles[i]; });
    max += 3;
  }
  // Share of the points a role could have got, as 0 to 100.
  return Object.fromEntries(ROLES.map((x) => [x, max ? Math.round((pts[x] / max) * 100) : 0])) as Record<Role, number>;
}

export function wantsOf(a: Answers): Wants {
  const w: Wants = { diff: 3, melee: 0.5, burst: 0.5, mobile: 0.5, ad: 0.5, tank: 0.5, utility: 0.5 };
  for (const q of QUESTIONS) {
    const pick = a[q.id];
    const want = pick === undefined ? undefined : q.answers[pick]?.want;
    if (want) Object.assign(w, want);
  }
  return w;
}

// ---------------------------------------------------------------- scoring

export const DIMS = ["diff", "melee", "burst", "mobile", "kind", "tank", "utility", "meta"] as const;
export type Dim = (typeof DIMS)[number];
export type Weights = Record<Dim, number>;
/** Which criteria come from which kind of source. */
export const DIM_SOURCE: Record<Dim, Source> = { diff: "riot", melee: "estime", burst: "estime", mobile: "estime", kind: "riot", tank: "riot", utility: "estime", meta: "mesure" };

export type Observed = Record<number, Partial<Record<Role, { games: number; winRate: number }>>>;

/** Marks of a champion in a role for each criterion, 1 to 5 where 5 is "closest to what you want". */
function marks(t: Traits, w: Wants, role: Role, obs: Observed | undefined): Record<Dim, number> {
  const near = (want: number, have: number) => 5 - 4 * Math.min(1, Math.abs(want - have));
  const ad = t.kind === "ad" ? 1 : t.kind === "ap" ? 0 : 0.5;
  const stat = obs?.[t.key]?.[role];
  // 50 % win rate is a 3; every point above or below moves it by half a mark, bounded.
  const meta = stat && stat.games >= 50 ? Math.max(1, Math.min(5, 3 + (stat.winRate - 0.5) * 50)) : 3;
  return {
    diff: 5 - Math.min(4, Math.abs(w.diff - t.diff) * 1.6),
    melee: near(w.melee, t.melee ? 1 : 0),
    burst: near(w.burst, t.burst ? 1 : 0.2),
    mobile: near(w.mobile, t.mobile ? 1 : 0),
    kind: near(w.ad, ad),
    tank: near(w.tank, Math.min(1, t.tank * 1.2)),
    utility: near(w.utility, t.utility),
    meta,
  };
}

/** Weights in %, summing to 100: what the player asked for counts most, the measured meta a little. */
export function weightsOf(a: Answers): Weights {
  const asked = (k: string) => a[k] !== undefined;
  const raw: Weights = {
    diff: asked("complexity") ? 3 : 1,
    melee: asked("range") ? 3 : 1,
    burst: asked("pace") ? 2 : 1,
    mobile: asked("mobility") ? 2 : 1,
    kind: asked("damage") ? 2 : 1,
    tank: asked("tank") ? 2 : 1,
    utility: asked("utility") ? 2 : 1,
    meta: a.reroll === 0 ? 3 : a.reroll === 1 ? 2 : 1,
  };
  const sum = DIMS.reduce((s, d) => s + raw[d], 0);
  const out = Object.fromEntries(DIMS.map((d) => [d, Math.round((raw[d] / sum) * 100)])) as Weights;
  out.diff += 100 - DIMS.reduce((s, d) => s + out[d], 0);
  return out;
}

export type Scored = { id: string; role: Role; score: number; marks: Record<Dim, number>; stat?: { games: number; winRate: number } };

/** Lanes of a champion: the roles it is really played in (at least 8 % of its games) when we have a sample, else the 1DIFF estimate. */
export function lanesFor(t: Traits, obs: Observed | undefined): Role[] {
  const o = obs?.[t.key];
  if (!o) return t.lanes;
  const total = ROLES.reduce((s, x) => s + (o[x]?.games ?? 0), 0);
  if (total < 100) return t.lanes;
  const real = ROLES.filter((x) => (o[x]?.games ?? 0) / total >= 0.08).sort((x, y) => (o[y]?.games ?? 0) - (o[x]?.games ?? 0));
  return real.length ? real : t.lanes;
}

/** All champions in all their lanes, best first. `roleShare` (0 to 100 per role) counts for a part when no role is imposed. */
export function matchChampions(all: Traits[], wants: Wants, weights: Weights, roleShare: Record<Role, number>, obs?: Observed, only?: Role): Scored[] {
  const out: Scored[] = [];
  for (const t of all) {
    for (const role of lanesFor(t, obs)) {
      if (only && role !== only) continue;
      const m = marks(t, wants, role, obs);
      const fit = DIMS.reduce((s, d) => s + m[d] * weights[d], 0) / 100;
      // Without an imposed role, the role the player fits is worth up to a mark and a half.
      const score = only ? fit : fit + (roleShare[role] / 100) * 1.5;
      out.push({ id: t.id, role, score: Math.round(score * 100) / 100, marks: m, stat: obs?.[t.key]?.[role] });
    }
  }
  return out.sort((x, y) => y.score - x.score);
}

export const bestRoles = (share: Record<Role, number>): Role[] => [...ROLES].sort((x, y) => share[y] - share[x]);
