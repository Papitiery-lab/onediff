import raw from "./data/spell-damage.json";

/** b = the caster's best element, z = the worst one. */
export type HitElement = "w" | "e" | "a" | "f" | "n" | "b" | "z";
/** One damage line. `shape` is the zone's letter code (80 = "P", one cell). */
export type Hit = { kind: "damage" | "steal"; el: HitElement; min: number; max: number; shape: number; p1: number; p2: number; /** 10% less per cell away from the aimed one, at most this many times. */ steps?: number; /** Its whole value with all the MP left, less as they are used. */ byMp?: true; /** Made of life: nothing of the attacker counts. */ raw?: true };
/**
 * The states of the game that change what a fighter can do or undergo (spell_states). free: nobody can tackle it. grounded (Gravity): no teleport, no swap. rooted: that,
 * neither pushed nor pulled, no tackle in either way. fixed: not moved at all. steady: neither pushed nor pulled. peaceful: deals no damage. unhealable: gets no life back.
 * disarmed: no weapon. hidden: the other side does not see it.
 */
export const STATE_KINDS = ["free", "grounded", "rooted", "fixed", "steady", "peaceful", "unhealable", "disarmed", "hidden"] as const;
export type State = (typeof STATE_KINDS)[number];
export const isState = (k: string): k is State => (STATE_KINDS as readonly string[]).includes(k);
/**
 * Marks of the Forgelance, which wait for something to happen. parade: its next attacker from beside is struck and pushed back. embrace: whoever attacks its bearer is eroded (value: in %).
 * noa: a push against an obstacle hurts more. Those of the Iop: condemned (Épée du Jugement protects more), storm (Tempête de Puissance; value: casts in a row), friction, massacre (value: % of its
 * losses shared around), sentence (strikes around at the end of the turn), stride (value: power for each MP walked). Those of the Féca: star (shares its armours), ataraxia (ends at the
 * first blow), barricade and bastion (value: MP or power gained when struck), barrier (a ring to come). Those of the Osamodas: vulture
 * (whoever strikes its bearer is healed; value: in %), cortege (its creatures cost less, and fall at the start of its turns), bestial (they are given up), communion (blows are shared), leash (follows its
 * master), relay (the next swap goes through it), guarded (value: the number of who takes its blows), rebirth (healed and back where it was, a turn later). "armor" is flat damage less for each blow, at level 1 (see `armorOf`).
 */
export const MARKS = ["parade", "embrace", "noa", "condemned", "storm", "friction", "massacre", "sentence", "stride", "star", "ataraxia", "barricade", "bastion", "barrier", "torment", "infusion", "maim", "bond", "thorns", "pillory", "shelter", "penance", "libation", "berserk", "ritual", "vulture", "cortege", "bestial", "communion", "leash", "relay", "guarded", "rebirth"] as const;
export type Mark = (typeof MARKS)[number];
export const isMark = (k: string): k is Mark => (MARKS as readonly string[]).includes(k);
/** base, reach = base damage and maximum range of one spell; taken = % more damage taken by the enemy hit. */
export type BuffStat = "ap" | "mp" | "dmg" | "range" | "power" | "str" | "agi" | "cha" | "int" | "crit" | "critDmg" | "pushDmg" | "finalDmg" | "meleeDmg" | "rangedDmg" | "spellDmg" | "weaponPower" | "base" | "reach" | "summons" | "taken"
  /* In a duel only: what gets away, holds back, dodges or takes AP and MP, resists, protects (life points), or works at each turn (life points). */
  | State | Mark | "armor" | "erosion" | "healTaken" | "vit" | "finalHeal" | "critRes" | "pushRes" | "heal"
  | "flee" | "lock" | "apDodge" | "mpDodge" | "apLoss" | "mpLoss" | "res" | "resEarth" | "resFire" | "resWater" | "resAir" | "meleeRes" | "rangedRes" | "shield" | "regen" | "poison" | Script;
/** Of the spells played line by line (poutch/script.ts). mark, unmark: a state of the game, on or silenced. hook: waits for something to happen. tune: changes a spell. loose: holds nobody back. mute: casts nothing. */
export type Script = "mark" | "unmark" | "hook" | "tune" | "loose" | "mute" | "weaponDmg" | "combo";
export type Zone = { shape: number; p1: number; p2: number };
/** A bonus for `duration` turns (-1 = whole fight), starting `delay` turns later. */
export type Buff = {
  stat: BuffStat; min: number; max: number; duration: number; delay: number;
  /** The only spell it is for. */
  spell?: number;
  /** self: the caster. target: the enemy hit. ally: whoever of the caster's side stands in `zone`, the caster included. */
  on: "self" | "target" | "ally";
  zone?: Zone;
};
export type MoveKind = "push" | "slide" | "pull" | "advance" | "recoil" | "jump" | "swap" | "mirror" | "mirrorTarget" | "mirrorCenter" | "approach" | "back" | "pushTo" | "carry" | "throw";
/** One movement of a spell. `enemy`, `ally`, `caster`: who it moves; `fromCaster`: away from (or to) the caster even when the zone has a centre; `before`: it happens before the damage. */
export type Move = Zone & { kind: MoveKind; cells: number; enemy: boolean; ally: boolean; caster: "" | "zone" | "always"; fromCaster: boolean; before: boolean; /** ram: only beside the target once there, by the cells there were between them. beside: only once beside the target. */ when: "" | "near" | "far" | "ram" | "beside" };
/** One effect of a trap, in the order of the game. `life`: only when the target is under half its life, or not. `lose`, `times`: % lost per cell from the centre, at most this many times. */
export type TrapEffect =
  | { do: "hit"; hit: Hit; lose: number; times: number; life: "" | "over" | "under" }
  | { do: "move"; move: Move }
  | { do: "mp"; n: number; turns: number; zone: Zone }
  | { do: "taken"; n: number; turns: number; zone: Zone }
  | { do: "state"; state: State; turns: number; zone: Zone };
/** What a trap does. `zone`: the cells that set it off. `other`: it also does something we do not play. */
export type TrapKind = { zone: Zone; effects: TrapEffect[]; other: boolean };
/** A creature a spell puts on the board. `id` 0 = a double of the caster. `many`: how many at most, one per free cell of the zone. `over`: it takes the place of one of these; `leaf`: 1 = only a tree in leaf, -1 = only one that is not. */
export type Birth = Zone & { id: number; rank: number; many: number; over: number[]; leaf: -1 | 0 | 1 };
/** `then`: what takes its place, after how many turns. `stays`: turns before it goes away by itself (0 = it stays). `dearer`: one more AP for each one already there. */
export type Summoning = { rows: Birth[]; then: { id: number; rank: number; turns: number } | null; stays: number; dearer: boolean };
/**
 * What a spell does besides damage, bonuses and movements. `kind`: h.f, h.w, h.a, h.e, h.b = a heal of an element (b = the best one); hp = heal in % of the target's life;
 * hd = in % of the damage dealt; hg = life given by the caster; sl, sm = shield in % of the level or of the life; ap, mp = points taken ("!" = cannot be dodged, "+" = stolen);
 * d.<element> = poison; lose = life the caster gives up, in % of what it has left; life, eroded = neutral damage in % of the life left to the caster, or of the life no heal gives back; pace = MP given; reveal = the hidden ones in the zone are seen; shorten = turns taken off the bonuses and losses; vit = more life, in %; otherwise a characteristic up or down, or a state. `when`: at once, at the start or the end of each turn of who has it, or once when the turns to wait are over ("late").
 * `to`: 1 = the caster wherever it is, then in the zone: 2 = the caster, 4 = the heroes of its side, 8 = its summons, 16 = the heroes across, 32 = their summons. `each`: once for each enemy in the zone.
 */
export type Extra = { kind: string; min: number; max: number; turns: number; wait: number; when: "now" | "start" | "end" | "late"; to: number; zone: Zone; each: boolean; /** Only these creatures. */ only?: number[] };
/** A glyph: when it works, for how many turns (of the caster), and what it does to whoever stands in it. */
export type Glyph = { when: "start" | "end" | "aura"; turns: number; zone: Zone; hits: Hit[]; extras: Extra[] };
export type RankDamage = { rank: number; ap: number; hits: Hit[]; crit: Hit[]; buffs: Buff[] };
/**
 * ok: every damage line read. partial: the numbers are right, but the spell can deal more under a condition.
 * random: one of the lines, at random (never their sum). undecoded: damage we cannot state. none: no damage.
 */
export type DamageStatus = "ok" | "partial" | "random" | "undecoded" | "none";
/** How a spell deals with the Lance of the Forgelance: see `lanceOf` in scripts/dofus-spell-decode.mjs. */
export type LanceRule = {
  use: "hand" | "ground" | "either" | "fetch" | "home" | "any"; back: "" | "always" | "aimed"; ban: boolean; blind: boolean; first: boolean;
  /** Parade: what its attacker takes, and the cells it is pushed. */
  riposte?: { hit: Hit; push: number };
  /** Noa: what a push against an obstacle sets off. */
  burst?: Hit;
  /** Jormun: aimed at the Lance, along the line to it; on oneself, around the caster and around the Lance. */
  line?: Hit; around?: Hit;
  /** Holmgang: whoever crosses its edge is pulled back and struck. */
  circle?: { hit: Hit; pull: number; zone: Zone };
  /** Javelot-foudre: jumps to the closest enemy this far from the target. */
  bounce?: number;
  /** Éclipse: casts another spell at the next turn. */
  eclipse?: true;
};
export type SpellDamage = {
  status: DamageStatus;
  ranks: RankDamage[];
  rangeBoost: boolean;
  freeCell: boolean;
  /** Only on a cell where somebody stands. */
  takenCell: boolean;
  lance: LanceRule | null;
  perTarget: number | null;
  maxStack: number | null;
  firstTurn: number;
  /** Has bonuses that depend on something, so their value is not given. */
  unsureBuffs: boolean;
  moves: Move[];
  /** Can also move something in a way we do not play: a state, a later turn, a summon, at random. */
  otherMoves: boolean;
  trap: TrapKind | null;
  summon: Summoning | null;
  extras: Extra[];
  glyphs: Glyph[];
  /** Base damage gained for each enemy (or `all` = each fighter) in the zone, counted before it lands. */
  perHead: { n: number; zone: Zone; all: boolean; /** At most this many of them. */ most?: number } | null;
  /** Its blows also reach the allies of the caster, or the caster as well. */
  reach: "foes" | "allies" | "all";
  /** What it deals to summons, when that is not what it deals to players. */
  onSummons: { hits: Hit[]; crit: Hit[] } | null;
  /** Bonuses for the summons in the zone, never for the caster. */
  gifts: Buff[];
  /** The caster goes away with the spell (creatures). */
  dies: boolean;
  /** State a creature must be in to cast it: "evolved" (a turret at its last stage, not played here), "calm" or "changed" (Lapino). */
  needs: "evolved" | "calm" | "changed" | null;
  /** The states its caster cannot be in. */
  barred: State[];
  /** Its bonuses and losses that nothing makes shorter. */
  firm: string[];
};

type Row = ["d" | "s", HitElement, number, number, number, number, number, number?, 1?];
type BuffRow = [BuffStat, number, number, number, number?, number?, (0 | 1 | 2)?, number?, number?, number?];
type MoveRow = [MoveKind, number, number, number, number, 0 | 1, Move["caster"], 0 | 1, 0 | 1, Move["when"], 1?];
type TrapRow = ["h", "d" | "s", HitElement, number, number, number, number, number, number, number, 0 | 1 | 2] | ["m", ...MoveRow] | ["p" | "t", number, number, number, number, number] | ["s", State, number, number, number, number];
type ExtraRow = [string, number, number, number, number, 0 | 1 | 2 | 3, number, number, number, number, (0 | 1)?, number[]?];
type Entry = { no?: State[]; fm?: string[]; tc?: 1; ln?: [LanceRule["use"], LanceRule["back"], 0 | 1, 0 | 1, 0 | 1]; ld?: { ri?: [Row, number]; bu?: Row; li?: Row; ar?: Row; ci?: [Row, number, number, number, number]; bo?: number; ec?: 1 }; pe?: [number, number, number, number, 0 | 1, number?]; j?: [Row[], Row[]]; s: "ok" | "p" | "r" | "x" | "u"; al?: 1 | 2; bu?: 1; rb?: 1; fc?: 1; pg?: number; ms?: number; ic?: number; mv?: MoveRow[]; mx?: 1; su?: [[number, number, number, number, number, number, number[], -1 | 0 | 1][], [number, number, number] | null, number, number, 0 | 1]; gv?: [BuffStat, number, number, number, number, number, number, number][]; die?: 1; st?: 135 | 4168 | 4169; tr?: [number, number, number, TrapRow[], 0 | 1]; xt?: ExtraRow[]; gl?: [Glyph["when"], number, number, number, number, Row[], ExtraRow[]][]; r: [number, number, Row[], Row[], BuffRow[]][] };
const STATUS = { ok: "ok", p: "partial", r: "random", x: "undecoded", u: "none" } as const;
const DATA = raw as unknown as Record<string, Entry>;
const hit = (r: Row): Hit => ({ kind: r[0] === "s" ? "steal" : "damage", el: r[1], min: r[2], max: r[3], shape: r[4], p1: r[5], p2: r[6], ...(r[7] ? { steps: r[7] } : {}), ...(r[8] ? { byMp: true as const } : {}) });

const buff = ([stat, min, max, duration, delay = 0, spell = 0, who = 0, shape = 0, p1 = 0, p2 = 0]: BuffRow): Buff => ({
  stat, min, max, duration, delay, on: who === 1 ? "target" : who === 2 ? "ally" : "self", ...(spell ? { spell } : {}), ...(who ? { zone: { shape, p1, p2 } } : {}),
});
const move = ([kind, cells, shape, p1, p2, enemy, caster, from, before, when, ally]: MoveRow): Move => ({ kind, cells, shape, p1, p2, enemy: !!enemy, ally: !!ally || caster === "zone", caster, fromCaster: !!from, before: !!before, when });
const trapEffect = (r: TrapRow): TrapEffect => {
  if (r[0] === "h") return { do: "hit", hit: hit(r.slice(1, 8) as Row), lose: r[8], times: r[9], life: (["", "over", "under"] as const)[r[10]] };
  if (r[0] === "m") return { do: "move", move: move(r.slice(1) as MoveRow) };
  if (r[0] === "s") return { do: "state", state: r[1], turns: r[2], zone: { shape: r[3], p1: r[4], p2: r[5] } };
  return { do: r[0] === "p" ? "mp" : "taken", n: r[1], turns: r[2], zone: { shape: r[3], p1: r[4], p2: r[5] } };
};

const extra = ([kind, min, max, turns, wait, when, to, shape, p1, p2, each, only]: ExtraRow): Extra => ({ kind, min, max, turns, wait, when: (["now", "start", "end", "late"] as const)[when], to, zone: { shape, p1, p2 }, each: !!each, ...(only ? { only } : {}) });

function lanceRule({ ln, ld = {} }: Entry): LanceRule | null {
  if (!ln) return null;
  const [use, back, ban, blind, first] = ln;
  const { ri, bu, li, ar, ci, bo, ec } = ld;
  return {
    use, back, ban: !!ban, blind: !!blind, first: !!first, ...(ri ? { riposte: { hit: hit(ri[0]), push: ri[1] } } : {}), ...(bu ? { burst: hit(bu) } : {}), ...(li ? { line: hit(li) } : {}), ...(ar ? { around: hit(ar) } : {}),
    ...(ci ? { circle: { hit: hit(ci[0]), pull: ci[1], zone: { shape: ci[2], p1: ci[3], p2: ci[4] } } } : {}), ...(bo ? { bounce: bo } : {}), ...(ec ? { eclipse: true as const } : {}),
  };
}

export function damageOf(spellId: number): SpellDamage | null {
  const d = DATA[String(spellId)];
  if (!d) return null;
  return {
    status: STATUS[d.s],
    rangeBoost: !!d.rb,
    freeCell: !!d.fc,
    takenCell: !!d.tc,
    lance: lanceRule(d),
    perTarget: d.pg ?? null,
    maxStack: d.ms ?? null,
    firstTurn: d.ic ?? 0,
    unsureBuffs: !!d.bu,
    moves: (d.mv ?? []).map(move),
    otherMoves: !!d.mx,
    trap: d.tr ? { zone: { shape: d.tr[0], p1: d.tr[1], p2: d.tr[2] }, effects: d.tr[3].map(trapEffect), other: !!d.tr[4] } : null,
    summon: d.su ? {
      rows: d.su[0].map(([id, rank, many, shape, p1, p2, over, leaf]) => ({ id, rank, many: Math.max(1, many), shape, p1, p2, over, leaf })),
      then: d.su[1] && { id: d.su[1][0], rank: d.su[1][1], turns: d.su[1][2] }, stays: d.su[2], dearer: !!d.su[4],
    } : null,
    gifts: (d.gv ?? []).map(([stat, min, max, duration, delay, shape, p1, p2]) => ({ stat, min, max, duration, delay, on: "ally", zone: { shape, p1, p2 } })),
    extras: (d.xt ?? []).map(extra),
    glyphs: (d.gl ?? []).map(([when, turns, shape, p1, p2, h, x]) => ({ when, turns, zone: { shape, p1, p2 }, hits: h.map(hit), extras: x.map(extra) })),
    perHead: d.pe ? { n: d.pe[0], zone: { shape: d.pe[1], p1: d.pe[2], p2: d.pe[3] }, all: !!d.pe[4], ...(d.pe[5] ? { most: d.pe[5] } : {}) } : null,
    onSummons: d.j ? { hits: d.j[0].map(hit), crit: d.j[1].map(hit) } : null,
    reach: (["foes", "allies", "all"] as const)[d.al ?? 0],
    dies: !!d.die,
    needs: d.st ? ({ 135: "evolved", 4168: "calm", 4169: "changed" } as const)[d.st] : null,
    barred: d.no ?? [],
    firm: d.fm ?? [],
    ranks: d.r.map(([rank, ap, h, c, b]) => ({ rank, ap, hits: h.map(hit), crit: c.map(hit), buffs: b.map(buff) })),
  };
}

export const range = (h: Hit) => (h.min === h.max ? `${h.min}` : `${h.min}–${h.max}`);
