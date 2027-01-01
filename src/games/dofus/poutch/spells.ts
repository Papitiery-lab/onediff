import { spellIcon } from "../ankama-art";
import spellsData from "../data/spells.json";
import commonData from "../data/common-spells.json";
import creaturesData from "../data/creatures.json";
import creatureSpells from "../data/creature-spells.json";
import { damageOf, type Buff, type Extra, type Glyph, type Hit, type Move, type SpellDamage, type Summoning, type TrapKind } from "../spell-damage";
import { applyForge, type Forged } from "../mage";
import { itemIcon, type Effect, type Item } from "../model";
import { BLED } from "./blood";
import { ANYWHERE, SINGULAR } from "./feca";
import { GOB_WAIT, GOBS, TAMED } from "./osa";
import { inZone, same, type Cell, type RangeRule } from "./grid";
import { bredBy, isScripted, isWhole, SCRIPTED } from "./script";

type Raw = { i: number; c: number; v?: number; g?: 1; n: string; e: string; d: [string, string]; img: string; ap: number; r: [number, number]; cr: number; pt: number; cd: number; line: boolean; los: boolean; lvl: number };

/** simulated: all its damage. partial: its direct hit, more under a condition. random: one line of several. bonus: no damage, a bonus we know. move: only a movement. trap: lays a trap. summon: puts a creature on the board. gift: only a bonus for the summons. no: nothing we can state. */
export type SimStatus = "simulated" | "partial" | "random" | "bonus" | "move" | "trap" | "summon" | "gift" | "no";
export type SimSpell = {
  /** Played line by line, as the game data write it (script.ts). */
  script?: true;
  id: number;
  name: [string, string];
  text: [string, string];
  img: string;
  level: number;
  ap: number;
  range: RangeRule;
  rangeBoost: boolean;
  critChance: number;
  perTurn: number | null;
  perTarget: number | null;
  /** Turns between two casts, and the first turn it can be cast. */
  cooldown: number;
  firstTurn: number;
  /** Highest-rank hits and critical hits, as read from the data. */
  hits: Hit[];
  crit: Hit[];
  buffs: Buff[];
  maxStack: number | null;
  /** Its bonus on the enemy goes with the next attack. */
  once: boolean;
  /** Also gives bonuses whose value depends on something: we say it, without a number. */
  unsureBuffs: boolean;
  variantOf?: number;
  /** One of the six lineage spells of the Bellaphone: a fighter has only one of them. */
  lineage?: true;
  /** Counted with the Bellaura at its base size. */
  aura?: true;
  /** What it moves, in order. `otherMoves`: it can also move something in a way we do not play. */
  moves: Move[];
  otherMoves: boolean;
  /** The spell deals damage our data cannot state. */
  hiddenDamage: boolean;
  /** The trap it lays. */
  trap: TrapKind | null;
  /** The creatures it puts on the board. */
  summon: Summoning | null;
  /** Its bonuses that only the summons can get. */
  gifts: Buff[];
  /** Heals, shields, AP and MP taken, characteristics up or down, poisons: played in a duel. */
  extras: Extra[];
  glyphs: Glyph[];
  /** Only on a free cell, or only on somebody. Beside the other rules, which often say so already. */
  freeCell: boolean;
  takenCell: boolean;
  /** How it deals with the Lance of the Forgelance. */
  lance: SpellDamage["lance"];
  perHead: SpellDamage["perHead"];
  onSummons: SpellDamage["onSummons"];
  reach: SpellDamage["reach"];
  /** One of the elemental glyphs: a single one of them a turn. */
  elemental: boolean;
  dies: boolean;
  needs: SpellDamage["needs"];
  barred: SpellDamage["barred"];
  firm: SpellDamage["firm"];
  common: boolean;
  status: SimStatus;
  /** The weapon of the build, used like a spell. `others` = its effects that are not counted. */
  weapon?: { others: Effect[] };
};

/** Spells of the creatures of those classes. */
const BEASTS = new Set((spellsData as unknown as Raw[]).filter((s) => SCRIPTED.has(s.c)).flatMap((s) => bredBy(s.i)).flatMap((id) => (creaturesData as unknown as Record<string, { s: number[] }>)[id]?.s ?? []));
/** Maladresse d'Arme: it waits for a blow of a weapon. */
const CLUMSY = 24030;
const build = (s: Raw, common: boolean): SimSpell => {
  const script = isScripted(s.i) && (s.c === -1 ? BEASTS.has(s.i) : SCRIPTED.has(s.c) || s.i === CLUMSY);
  const d = damageOf(s.i);
  const top = d?.ranks.at(-1);
  const readable = d?.status === "ok" || d?.status === "partial" || d?.status === "random";
  // The damage of Parade waits for an attacker.
  const hits = readable && !d?.lance?.riposte ? (top?.hits ?? []) : [];
  // A bonus for an ally in the aimed cell alone cannot reach the caster when the spell is not cast on oneself.
  const reachesMe = (b: Buff) => b.on !== "ally" || s.r[0] === 0 || b.zone?.shape !== 80;
  const buffs = (top?.buffs ?? []).filter(reachesMe);
  const gifts = [...(top?.buffs ?? []).filter((b) => !reachesMe(b)), ...(d?.gifts ?? [])];
  const moves = d?.moves ?? [];
  const status: SimStatus = hits.length ? (d?.status === "ok" ? "simulated" : (d?.status as "partial" | "random")) : buffs.length ? "bonus" : moves.length ? "move" : d?.trap ? "trap" : d?.summon ? "summon" : gifts.length ? "gift" : script ? "bonus" : "no";
  return {
    ...(script ? { script: true as const } : {}),
    id: s.i,
    name: [s.n, s.e],
    text: s.d,
    img: spellIcon(s.img, s.n),
    level: s.lvl,
    ap: top?.ap ?? s.ap,
    range: { min: s.r[0], max: s.r[1], line: s.line, sight: s.los },
    rangeBoost: !!d?.rangeBoost,
    critChance: s.cr,
    perTurn: s.pt > 0 ? s.pt : null,
    perTarget: d?.perTarget ?? null,
    cooldown: GOBS[s.i] ? GOB_WAIT : s.cd,
    firstTurn: d?.firstTurn ?? 0,
    hits,
    crit: hits.length ? (top?.crit ?? []) : [],
    buffs,
    maxStack: d?.maxStack ?? null,
    once: /prochaine attaque/i.test(s.d[0]),
    unsureBuffs: !!d?.unsureBuffs,
    ...(s.v != null ? { variantOf: s.v } : {}),
    ...(s.g ? { lineage: true as const } : {}),
    ...(hits.length && /Bellaura/.test(s.d[0]) && (s.r[1] === 0 || /taille de la zone dépend/i.test(s.d[0])) ? { aura: true as const } : {}),
    moves,
    otherMoves: !!d?.otherMoves,
    // The text of a summoning spell tells the damage of the creature, which has its own spells here.
    hiddenDamage: d?.status === "undecoded" && !d.trap && !(d.summon && /^(Invoque|Remplace|Pose une Tourelle)/.test(s.d[0])),
    trap: d?.trap ?? null,
    summon: d?.summon ?? null,
    gifts,
    extras: d?.extras ?? [],
    glyphs: d?.glyphs ?? [],
    freeCell: !!d?.freeCell,
    takenCell: !!d?.takenCell,
    lance: d?.lance ?? null,
    perHead: d?.perHead ?? null,
    onSummons: d?.onSummons ?? null,
    reach: d?.reach ?? "foes",
    elemental: /d'autres glyphes élémentaires dans le même tour/.test(s.d[0]),
    dies: !!d?.dies,
    needs: d?.needs ?? null,
    barred: d?.barred ?? [],
    firm: d?.firm ?? [],
    common,
    status,
  };
};

/** Base damage a spell gains from who stands in its zone: its `foes`, and for some spells the caster's side too, each cell counted once. */
export const headsIn = (s: Pick<SimSpell, "perHead">, from: Cell, aim: Cell, foes: Cell[], own: Cell[]): number => {
  const h = s.perHead;
  if (!h) return 0;
  const cells = h.all ? [...foes, ...own] : foes;
  return h.n * Math.min(h.most ?? Infinity, cells.filter((c, i) => i === cells.findIndex((o) => same(o, c)) && inZone(h.zone.shape, h.zone.p1, h.zone.p2, from, aim, c)).length);
};

/** The spells a class can use in the Poutch: its own (variants included), then the spells every class can get. */
export function spellsOf(classId: number): SimSpell[] {
  const own = (spellsData as unknown as Raw[]).filter((s) => s.c === classId).map((s) => build(s, false));
  return [...own, ...(commonData as unknown as Raw[]).map((s) => build(s, true))];
}

const CREATURE_SPELLS = new Map((creatureSpells as unknown as Raw[]).map((s) => [s.i, build(s, false)]));
/** The spells of a creature, by their ids. */
export const creatureSpellsOf = (ids: number[]): SimSpell[] => ids.flatMap((i) => { const s = CREATURE_SPELLS.get(i); return s ? [s] : []; });

/** Damage and steal lines written on weapons, by effect id. */
const WEAPON_HIT: Record<number, [Hit["kind"], Hit["el"]]> = {
  195: ["damage", "n"], 194: ["damage", "e"], 198: ["damage", "f"], 214: ["damage", "w"], 189: ["damage", "a"], 248: ["damage", "b"],
  223: ["steal", "n"], 221: ["steal", "e"], 193: ["steal", "f"], 203: ["steal", "w"], 224: ["steal", "a"], 257: ["steal", "b"],
};
/** What a weapon also does when it hits: heals, AP or MP taken, a spell. Shown, not counted. */
const WEAPON_OTHER = new Set([261, 278, 179, 238, 233, 163, 145]);
/** The movements written on weapons ("Repousse de 3 cases"), played after the blow, on everybody it reaches. The last one moves who strikes. */
const WEAPON_MOVE: Record<number, Move["kind"]> = { 225: "push", 255: "pull", 258: "advance" };

/** The weapon of a build as an attack of the Poutch: its own damage, cost, range, critical and zone, in the element a potion gave it. A critical hit adds the weapon's bonus to each line. */
export function weaponOf(it: Item | undefined, forged?: Forged): SimSpell | null {
  if (!it?.w) return null;
  const { ap, r, c, cb, m, l, d, z, s } = it.w;
  const zone = { shape: (z ?? "P").charCodeAt(0), p1: Number(z?.slice(1) || 0), p2: 0, ...(s ? { steps: s } : {}) };
  const hits: Hit[] = applyForge(it.f, forged).flatMap(([id, min, max]) => (WEAPON_HIT[id] ? [{ kind: WEAPON_HIT[id][0], el: WEAPON_HIT[id][1], min, max: Math.max(min, max), ...zone }] : []));
  const moves = it.f.flatMap(([id, min]): Move[] => (WEAPON_MOVE[id] ? [{ kind: WEAPON_MOVE[id], cells: min, shape: zone.shape, p1: zone.p1, p2: 0, enemy: true, ally: true, caster: "", fromCaster: false, before: false, when: "" }] : []));
  return {
    id: -it.i, name: [it.n, it.e], text: ["", ""], img: itemIcon(it.ic), level: it.l, ap,
    range: { min: r[0], max: r[1], line: !!l, sight: true, diagonal: !!d }, rangeBoost: false,
    critChance: c, perTurn: m > 0 ? m : null, perTarget: null, cooldown: 0, firstTurn: 0,
    hits, crit: c > 0 ? hits.map((h) => ({ ...h, min: h.min + cb, max: h.max + cb })) : [],
    buffs: [], maxStack: null, once: false, unsureBuffs: false, moves, otherMoves: false, hiddenDamage: false, trap: null, summon: null, gifts: [], extras: [], glyphs: [], freeCell: false, takenCell: false, lance: null, perHead: null, onSummons: null, reach: "allies", elemental: false, dies: false, needs: null, barred: [], firm: [], common: false,
    status: hits.length ? "simulated" : "no",
    weapon: { others: it.f.filter((e) => WEAPON_OTHER.has(e[0])) },
  };
}

/** A bonus only for the caster's side: the spell is then cast on oneself. */
export const forSelf = (s: SimSpell) => s.range.max === 0 || (s.range.min === 0 && !s.hits.length && !s.moves.length && !s.summon && s.buffs.length > 0 && s.buffs.every((b) => b.on === "ally"));
/**
 * Who, on the caster's side, gets a bonus of a spell: the numbers of those in its zone (players up to 0, summons from 1).
 * When a spell has one value for its summons and another for the rest, each gets its own.
 */
export function gets(s: Pick<SimSpell, "buffs" | "gifts">, b: Buff, caster: number, inside: number[]): number[] {
  if (b.on !== "ally") return [caster];
  const gift = s.gifts.includes(b);
  const twice = (gift ? s.buffs.filter((o) => o.on === "ally") : b.on === "ally" ? s.gifts : []).some((o) => o.stat === b.stat);
  return inside.filter((n) => (n === caster ? !gift : !!b.zone && !b.spell) && (!twice || n > 0 === gift));
}
/** Families of the spell list: an attack that also moves is in both. */
export type Family = "hit" | "bonus" | "guard" | "move" | "trap" | "summon";
export const familiesOf = (s: SimSpell): Family[] => [...(s.hits.length ? ["hit" as const] : []), ...(s.buffs.length || s.gifts.length ? ["bonus" as const] : []), ...(s.moves.length ? ["move" as const] : []), ...(s.trap ? ["trap" as const] : []), ...(s.summon ? ["summon" as const] : [])];

/** What the text of a spell says it is for: whatever it names first. */
const TOLD: [Family, RegExp][] = [
  ["trap", /pose(?:r)? (?:un glyphe|un portail|une rune)/i], ["move", /téléporte|échange|repousse|attire|rapproche|déplace/i], ["hit", /occasionne|vole (?:de|les)|l'explosion|son explosion/i],
  ["guard", /bouclier|soign|réduit les dommages|partage|insoignable|invulnérable/i], ["bonus", /augmente|rend \d/i], ["summon", /^invoque/i],
];
const toldOf = (s: SimSpell): Family => TOLD.map(([f, re]) => [f, s.text[0].search(re)] as const).filter(([, n]) => n >= 0).sort((a, b) => a[1] - b[1])[0]?.[0] ?? "bonus";
/** The families in a duel, where heals, shields, glyphs and AP or MP taken away are played too. */
export function duelFamiliesOf(s: SimSpell): Family[] {
  const kinds = s.extras.map((e) => e.kind.split(".")[0]);
  const own = new Set<Family>(familiesOf(s));
  if (kinds.some((k) => /^(h|hp|hd|hg|sl|sm|regen|armor)$/.test(k))) own.add("guard");
  if (s.glyphs.length) own.add("trap");
  if (kinds.some((k) => k === "d" || k === "gobble" || /^(ap|mp)[!+]?$/.test(k))) own.add("hit");
  // Played line by line, or not played yet: what the text says it is for. Every spell has a kind, so that none is found in the full list only.
  if (!own.size) own.add(kinds.length ? "bonus" : toldOf(s));
  return (["hit", "bonus", "guard", "move", "trap", "summon"] as const).filter((f) => own.has(f));
}

export const isUsable = (s: SimSpell) => s.status !== "no" && s.needs !== "evolved";

/** Effects our fight does not know, read in the French text. */
const UNKNOWN = /téléfrag|intercepte|partage les dommages|renvoie|illusion|\bcarte|\brage\b|combo/i;
/** Those it knows, but does not find in every spell that talks about them. */
const PLAYED: [RegExp, RegExp][] = [
  [/érod/i, /^erosion$/], [/soins reçus/i, /^healTaken$/], [/insoignable/i, /^unhealable$/], [/pesanteur/i, /^grounded$/], [/inébranlable/i, /^steady$/], [/indéplaçable/i, /^fixed$/], [/enracin/i, /^rooted$/],
  [/invisib/i, /^(hidden|reveal)$/], [/pacifiste/i, /^peaceful$/], [/durée des effets/i, /^shorten$/], [/vitalité/i, /^vit$/],
];
const kindsOf = (s: Pick<SimSpell, "extras" | "glyphs" | "trap">) => [...s.extras, ...s.glyphs.flatMap((g) => g.extras)].map((e) => e.kind).concat(s.trap?.effects.flatMap((e) => (e.do === "state" ? [e.state] : [])) ?? []);
/** Does the fight leave out a part of what this spell does? */
export const partly = (s: SimSpell) => (s.script ? !isWhole(s.id) : !s.lance && !WHOLE.has(s.id) && (s.hiddenDamage || s.status === "partial" || s.unsureBuffs || s.otherMoves || !!s.weapon?.others.length || UNKNOWN.test(s.text[0])
  || PLAYED.some(([told, kind]) => told.test(s.text[0]) && !kindsOf(s).some((k) => kind.test(k)))));
/** Read one by one: their text says "if", and all of it is played. Étreinte de Valkyr, then those of the Iop (iop.ts) and Pugilat, and those of the Féca (feca.ts). */
const WHOLE = new Set([23838, 13117, 13143, 13147, 13121, 13112, 13113, 13156, 13146, ...ANYWHERE.keys(), ...SINGULAR, ...BLED, ...TAMED]);

/** What a player already did with a spell, to apply its cast limits. */
export type Cast = { spell: number; turn: number; onTarget: boolean };
export type Limit = "ap" | "turn" | "target" | "cooldown" | "early";

/** Turns to wait before a spell can be cast again, or for the first time: 0 when nothing holds it back. */
export function waitOf(s: Pick<SimSpell, "id" | "cooldown" | "firstTurn">, turn: number, casts: Pick<Cast, "spell" | "turn">[]): number {
  const last = casts.reduce((n, c) => (c.spell === s.id ? Math.max(n, c.turn) : n), -Infinity);
  return Math.max(0, s.firstTurn + 1 - turn, s.cooldown > 0 ? s.cooldown - (turn - last) : 0);
}

/** The cast limit that stops a spell now, or null. */
export function limitOf(s: SimSpell, now: { ap: number; turn: number; casts: Cast[]; onTarget: boolean }, /** Its cost, when something changed it. */ ap = s.ap): Limit | null {
  const mine = now.casts.filter((c) => c.spell === s.id);
  const here = mine.filter((c) => c.turn === now.turn);
  if (now.turn <= s.firstTurn) return "early";
  if (s.perTurn !== null && here.length >= s.perTurn) return "turn";
  if (s.perTarget !== null && now.onTarget && here.filter((c) => c.onTarget).length >= s.perTarget) return "target";
  if (s.cooldown > 0 && mine.some((c) => now.turn - c.turn < s.cooldown)) return "cooldown";
  if (ap > now.ap) return "ap";
  return null;
}
