"use client";

/* The Poutch: the fight takes the whole page, everything else is laid over the arena. */
import { useEffect, useMemo, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { BookOpen, BrickWall, ChevronDown, ChevronsUp, Footprints, Info, LayoutGrid, ListFilter, Map as MapIcon, Move, PawPrint, RotateCcw, ScrollText, Shirt, SlidersHorizontal, Swords, Target as TargetIcon, Undo2, Volume2, VolumeX, X, Zap, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { Link } from "@/i18n/navigation";
import { toast } from "@/components/common/toaster";
import starters from "../data/starters.json";
import { className as classLabel, type Catalog } from "../catalog-lite";
import type { GalleryBuild } from "../gallery";
import { computeBuild, itemIcon, SLOT_IDS, type Build, type SlotId } from "../model";
import { elementOf, pushHit, spellHit, trapHits, type Attacker, type Element, type Range3, type Target } from "../poutch/damage";
import { at, dist, FIELD, inZone, key, reach, same, TRAINING, walk, zoneKnown, type Cell, type Reach } from "../poutch/grid";
import { ARENAS } from "../poutch/arenas";
import { bonusOf, boosted, nextTurn, per, total, type Active } from "../poutch/bonus";
import { roundTotals } from "../poutch/rounds";
import { isMuted, playSound, setMuted, soundOf, type Sound } from "../poutch/sounds";
import { bonusesOf, solver, stack, type Best } from "../poutch/chain";
import { covers, play, seenBy, seenByPlayer, stepTo, type Laid, type Moved, type Places, type Sprung } from "../poutch/moves";
import { arrive, creatureOf, leave, nextRound, plan, slotsUsed, standing, worthOf, type Ally, type Creature, type Summoner } from "../poutch/summons";
import { creatureSpellsOf, familiesOf, forSelf, isUsable, limitOf, spellsOf, weaponOf, type Cast, type Family, type SimSpell } from "../poutch/spells";
import { range as span, type BuffStat, type Hit, type TrapKind, type Zone } from "../spell-damage";
import { newId, useBuilds } from "./my-data";
import { PASTED, pastedBuild } from "../pasted";
import { GearPicker, type Pasted } from "./gear-picker";
import { EffectList, EL_COLOR, EL_STAT, StatIcon, StatText } from "./stat-icon";
import { ArenaPicker } from "./arena-picker";
import { FullPage, FullScreenButton, GLASS, ICON_BUTTON, Panel, useHeight } from "./full-screen";
import { FILL, PoutchBoard, type Fx, type Tint } from "./poutch-board";
import { ClassPicker } from "./ui";
import { officialArt } from "../look";
import { useCatalog } from "./use-catalog";

type Lang = "fr" | "en";
type Open = "gear" | "map" | "journal" | "setup" | "spell" | "best" | "compare";
type Tool = "play" | "dummy" | "wall";
/** Where each stood before the last move, and whether the dummy is carried. */
type Trail = Pick<Places, "meBefore" | "dummyBefore" | "carried">;
const NO_TRAIL: Trail = { meBefore: null, dummyBefore: null, carried: false };
/** A spell cast. `bonus` = the bonuses active at that moment, to play the same hit again with another build. */
type Shot = Cast & { kind: "cast"; n: number; name: string; img: string; ap: number; range: Range3 | null; crit: Range3 | null; color: string | null; el: Element | null; edge: boolean; melee: boolean; bonus: Active[]; gave: Active[]; from: Cell; aim: Cell; to: Cell; /** Pushback damage, and the cells the push had left. */ push: number; crash: number; moved: Moves; /** It laid a trap. */ laid?: true; /** Who cast it: 0 for the player, else a summon, as it was then. */ by: number; ally?: Pick<Ally, "creature" | "bonus">; /** What it put on the board. */ born?: { name: string; count: number } };
/** What a cast moved: cells covered by each, or the two swapped, the dummy carried or thrown. */
type Moves = { swapped: boolean; dummy: number; me: number; held: "carried" | "thrown" | null };
/** A trap that went off. `before`: what the dummy was like then, to play the same hit again with another build. */
type Snap = { kind: "trap"; n: number; turn: number; name: string; img: string; sprung: Sprung; range: Range3 | null; push: number; el: Element | null; bonus: Active[]; before: { taken: number; left: number }; edge: false };
/** A summon that went away, or changed into another. */
type Gone = { kind: "gone"; n: number; turn: number; name: string; img: string; into: string | null };
/** One line of the fight journal: everything done, newest first. */
type Line = Shot | Snap | Gone | { kind: "walk"; n: number; turn: number; mp: number; by: number; name: string } | { kind: "dummy"; n: number; turn: number };
/** The fight as it stood before an action, to take it back. */
type Fight = { me: Cell; dummy: Cell; trail: Trail; turn: number; spent: { ap: number; mp: number }; active: Active[]; log: Line[]; traps: Laid[]; allies: Ally[] };
type Sheet = { atk: Attacker; ap: number; mp: number; range: number; crit: number; life: number; summons: number };

const OFFICIAL = starters as unknown as GalleryBuild[];
const ELS: Element[] = ["neutral", "earth", "fire", "water", "air"];
const PERCENT = new Set<BuffStat>(["crit", "finalDmg", "meleeDmg", "rangedDmg", "spellDmg", "taken"]);
const FIELD_CLS = "h-10 w-full rounded-lg border border-border bg-background px-2 text-sm text-foreground tabular-nums";
/** Bonuses that have no line in the character sheet borrow the closest icon. */
const ICON: Partial<Record<BuffStat, string>> = { base: "dmg", reach: "range", taken: "dmg" };
/** The sign and colour of each kind of spell: the same on the filters and on the icons. */
const MARK: Record<Family, { icon: LucideIcon; text: string; bg: string }> = {
  hit: { icon: Swords, text: "text-danger", bg: "bg-danger" },
  bonus: { icon: ChevronsUp, text: "text-success", bg: "bg-success" },
  move: { icon: Move, text: "text-info-text", bg: "bg-info-text" },
  trap: { icon: TargetIcon, text: "text-mustard", bg: "bg-mustard" },
  summon: { icon: PawPrint, text: "text-[#a86fd0]", bg: "bg-[#a86fd0]" },
};
const START_ME = at(2, 10);
// Four cells away in a straight line, to the right: neither hides the other.
const START_DUMMY: Cell = { x: START_ME.x + 4, y: START_ME.y };

/** Item lines "Trap power" and "Trap damage", by effect id. */
const TRAP_POWER = 106;
const TRAP_DAMAGE = 112;
/** The colour of a trap: its element, grey when it deals nothing. */
const trapEl = (k: TrapKind, a: Attacker): Element | null => { const h = k.effects.find((e) => e.do === "hit"); return h?.do === "hit" ? elementOf(h.hit.el, a.chars) : null; };
const trapColor = (k: TrapKind, a: Attacker) => { const el = trapEl(k, a); return el ? EL_COLOR[el] : "#8b8794"; };

/** Totals of the build. computeBuild already caps what the gear gives; passives come on top. */
function sheetOf(b: Pick<Build, "level" | "roll" | "slots" | "points" | "scrolls" | "cls"> | null, cat: Catalog): Sheet {
  const build = { id: "p", at: "", name: "", note: "", ...(b ?? { cls: "", level: 200, roll: "max" as const, scrolls: false, slots: {}, points: { vit: 0, wis: 0, str: 0, int: 0, cha: 0, agi: 0 } }) };
  const s = computeBuild(build, cat.itemById, cat.setById, cat.classBySlug.get(build.cls)).stats;
  // Lines for traps only are not in the character sheet: read on the items.
  const forTraps = (id: number) => SLOT_IDS.flatMap((slot) => cat.itemById.get(build.slots[slot] ?? -1)?.f ?? []).filter((f) => f[0] === id)
    .reduce((n, f) => n + (build.roll === "max" ? f[2] : build.roll === "min" ? f[1] : Math.round((f[1] + f[2]) / 2)), 0);
  return {
    ap: s.ap, mp: s.mp, range: s.range, crit: s.crit, summons: s.summons, life: 50 + 5 * build.level + s.vit,
    atk: {
      chars: { neutral: s.str, earth: s.str, fire: s.int, water: s.cha, air: s.agi }, power: s.power, damage: s.dmg,
      elementDamage: { neutral: s.dmgNeutral, earth: s.dmgEarth, fire: s.dmgFire, water: s.dmgWater, air: s.dmgAir },
      critDamage: s.critDmg, spellPct: s.spellDmg, weaponPct: s.weaponDmg, meleePct: s.meleeDmg, rangedPct: s.rangedDmg, finalPct: s.finalDmg, pushDamage: s.pushDmg, level: build.level,
      trapPower: forTraps(TRAP_POWER), trapDamage: forTraps(TRAP_DAMAGE),
    },
  };
}

/** Plays one step of a turn after a moment, long enough to see the one before. Mounted anew for each step. */
function NextStep({ onStep }: { onStep: () => void }) {
  const step = useRef(onStep);
  useEffect(() => {
    const id = setTimeout(() => step.current(), 750);
    return () => clearTimeout(id);
  }, []);
  return null;
}
/** Several of the same that go away together make one line. */
const goneLines = (l: { name: string; img: string; into: string | null }[], from: number, turn: number): Gone[] => {
  const names = [...new Map(l.map((x) => [`${x.name}|${x.into}`, x])).values()];
  return names.map((x, i) => { const n = l.filter((o) => o.name === x.name && o.into === x.into).length; return { kind: "gone", n: from + names.length - i, turn, ...x, name: n > 1 ? `${x.name} × ${n}` : x.name }; });
};
/** One spell can lengthen the range of thirty: said once. */
const tidy = <T extends { stat: BuffStat; spell?: number }>(l: T[]) => l.filter((b, i) => b.stat !== "reach" || l.findIndex((o) => o.stat === "reach" && o.spell === b.spell) === i);
/** What the player hands down to a summon, with the bonuses it has at that moment. */
const summonerOf = (s: Sheet, bonus: Active[]): Summoner => ({ atk: boosted(s.atk, bonus), life: s.life, mp: s.mp + total(bonus, "mp"), crit: s.crit + total(bonus, "crit"), range: s.range + total(bonus, "range") });
/** The Lapino spell that changes what it can cast. */
const MUTATION = 25787;
const ALLY_COLOR = "#a86fd0";

/** The Poutch: a training dummy on a fight board, hit with the spells of any class and the gear of a build. Damage is provisional until the formula is calibrated. */
export function PoutchUi() {
  const t = useTranslations("Dofus");
  const lang = useLocale() as Lang;
  const en = lang === "en" ? 1 : 0;
  const cat = useCatalog();
  const [saved, updateSaved, ready] = useBuilds();
  const [cls, setCls] = useState("sacrieur");
  const [buildId, setBuildId] = useState("");
  const [rival, setRival] = useState("");
  const [tab, setTab] = useState<"class" | "common">("class");
  const [showAll, setShowAll] = useState(false);
  const [family, setFamily] = useState<Family | "all">("all");
  const [tool, setTool] = useState<Tool>("play");
  const [me, setMe] = useState<Cell>(START_ME);
  const [dummy, setDummy] = useState<Cell>(START_DUMMY);
  const [trail, setTrail] = useState<Trail>(NO_TRAIL);
  const [traps, setTraps] = useState<Laid[]>([]);
  const [allies, setAllies] = useState<Ally[]>([]);
  // Who plays: 0 for the player, else the number of a summon.
  const [who, setWho] = useState(0);
  const [walls, setWalls] = useState<ReadonlySet<string>>(new Set());
  // The Kolizeum arena, or null for the training field.
  const [arenaId, setArenaId] = useState<number | null>(null);
  const [open, setOpen] = useState<Open | null>(null);
  const [muted, setMute] = useState(false);
  /** With a finger: the cell chosen first, that a second tap confirms. */
  const [pinned, setPinned] = useState<Cell | null>(null);
  const [topRef, topH] = useHeight();
  const [dockRef, dockH] = useHeight();
  /** The spell filters, folded on a phone. */
  const [filters, setFilters] = useState(false);
  // The gear made from a pasted list, and what was read in it.
  const [pasted, setPasted] = useState<{ build: Build; read: Pasted } | null>(null);
  const [sel, setSel] = useState<number | null>(null);
  const [turn, setTurn] = useState(1);
  const [spent, setSpent] = useState({ ap: 0, mp: 0 });
  const [active, setActive] = useState<Active[]>([]);
  const [log, setLog] = useState<Line[]>([]);
  const [hpMax, setHpMax] = useState(5000);
  const [res, setRes] = useState({ pct: per(() => 0), flat: per(() => 0), push: 0 });
  const [fx, setFx] = useState<Fx | null>(null);
  const [aimed, setAimed] = useState<Cell | null>(null);
  // The best turn found, and the state of the fight it was found for.
  const [best, setBest] = useState<{ key: string; turn: Best } | "busy" | null>(null);
  const [canWalk, setCanWalk] = useState(true);
  /** What is left to play of that turn. */
  const [queue, setQueue] = useState<({ walk: Cell } | { cast: SimSpell })[]>([]);
  const [past, setPast] = useState<Fight[]>([]);
  // The address already read. The page stays alive when the player moves to another one: coming back with a new address must open the new build.
  const started = useRef<string | null>(null);

  const builds = useMemo(() => new Map<string, Build | GalleryBuild>([...OFFICIAL.map((b) => [b.id, b] as const), ...saved.map((b) => [b.id, b] as const), ...(pasted ? [[PASTED, pasted.build] as const] : [])]), [saved, pasted]);
  // The build named in the address (from the character sheet), else the last saved one, else one of ours.
  useEffect(() => {
    if (started.current === window.location.search || !ready || !cat) return;
    const asked = new URLSearchParams(window.location.search).get("b");
    // Saved on another device: the account's list comes a moment after the browser's, this runs again when it does.
    started.current = !asked || builds.has(asked) ? window.location.search : null;
    const first = (asked && builds.get(asked)) || saved[0] || OFFICIAL[0];
    setBuildId(first.id);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (first.cls) setCls(first.cls);
    // Sent here from a build: ready to hit, with its weapon if it reaches the dummy, else with the first spell that does.
    if (asked && first.id === asked) {
      const own = spellsOf(cat.classBySlug.get(first.cls || "sacrieur")?.i ?? 0).filter((s) => !s.common && s.level <= first.level);
      const arm = first.slots.weapon != null ? weaponOf(cat.itemById.get(first.slots.weapon), first.forged) : null;
      const go = [...(arm ? [arm] : []), ...own].find((s) => s.hits.length > 0 && s.firstTurn === 0 && reach(s.range, START_ME, START_DUMMY, new Set()) === "ok");
      if (go) setSel(go.id);
    }
  }, [ready, cat, builds, saved]);

  const arena = ARENAS.find((a) => a.id === arenaId) ?? null;
  const field = arena?.field ?? TRAINING;
  const build = builds.get(buildId) ?? null;
  const sheet = useMemo(() => (cat ? sheetOf(build, cat) : null), [build, cat]);
  const other = builds.get(rival) ?? null;
  const otherSheet = useMemo(() => (cat && other ? sheetOf(other, cat) : null), [other, cat]);
  const info = cat?.classBySlug.get(cls);
  const spells = useMemo(() => (info ? spellsOf(info.i) : []), [info]);
  const weaponIn = (b: Build | GalleryBuild | null) => (cat && b?.slots.weapon != null ? weaponOf(cat.itemById.get(b.slots.weapon), b.forged) : null);
  const weapon = weaponIn(build);
  const otherWeapon = weaponIn(other);
  const spellById = useMemo(() => new Map(spells.map((s) => [s.id, s])), [spells]);
  const byId = { get: (id: number) => (id < 0 ? (weapon?.id === id ? weapon : undefined) : (spellById.get(id) ?? creatureSpellsOf([id])[0])) };
  const icons = useMemo(() => {
    if (!cat || !build) return {};
    return Object.fromEntries(SLOT_IDS.flatMap((s) => { const it = build.slots[s] == null ? undefined : cat.itemById.get(build.slots[s] as number); return it ? [[s, itemIcon(it.ic).replace("-64.png", "-128.png")]] : []; })) as Partial<Record<SlotId, string>>;
  }, [cat, build]);
  const tgt: Target = useMemo(() => ({ resistPct: res.pct, resistFlat: res.flat, resistPush: res.push, taken: total(active, "taken") }), [res, active]);

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setMute(isMuted()), []);

  if (!cat || !sheet) return <FullPage label={t("poutchTitle")}><p className="grid h-full animate-pulse place-items-center text-muted-foreground">{t("loading")}</p></FullPage>;

  const gained = (k: "ap" | "mp") => total(bonusOf(active, 0), k);
  /** What a fighter of the player's side has now: its characteristics with its bonuses, and what is left of its AP and MP. */
  const stateOf = (a: Ally | null) => {
    const own = a ? worthOf(a.creature, summonerOf(sheet, a.bonus)) : sheet;
    const bonus = bonusOf(active, a?.n ?? 0);
    const used = a?.spent ?? spent;
    return { own, bonus, atk: boosted(own.atk, bonus), ap: own.ap + total(bonus, "ap") - used.ap, mp: own.mp + total(bonus, "mp") - used.mp, po: own.range + total(bonus, "range"), crit: own.crit + total(bonus, "crit") };
  };
  const ally = allies.find((a) => a.n === who) ?? null;
  const { bonus, atk, ap, mp, po, crit: critNow } = stateOf(ally);
  // Traps are the player's, whoever sets them off.
  const myAtk = ally ? stateOf(null).atk : atk;
  const self = ally ? ally.at : me;
  const nameOfAlly = (a: Pick<Ally, "creature" | "spell">) => (a.creature.double ? (spellById.get(a.spell)?.name ?? a.creature.name)[en] : a.creature.name[en]);
  const imgOf = (a: Pick<Ally, "spell">) => byId.get(a.spell)?.img ?? "";
  const everyone = [{ n: 0, at: me }, ...allies];
  /** Bombs, trees, walls: they stand there, and do nothing by themselves. */
  const isObject = (a: Ally) => !a.creature.spells.length && stateOf(a).own.mp === 0;
  const bodyAt = (c: Cell) => everyone.find((b) => same(b.at, c));
  const spell = sel == null ? undefined : byId.get(sel);
  const maxOf = (s: SimSpell) => Math.max(s.range.min, s.range.max + (s.rangeBoost ? po : 0) + total(bonus, "reach", s.id));
  const selfOnly = forSelf;
  const casts = log.filter((l): l is Shot => l.kind === "cast");
  /** Everything that can hurt the dummy: spells, and traps that went off. */
  const strikes = log.filter((l): l is Shot | Snap => l.kind === "cast" || l.kind === "trap");
  const hits = strikes.filter((l) => l.range || l.push);
  const taken = hits.reduce((n, l) => [n[0] + l.push + (l.edge ? 0 : (l.range?.min ?? 0)), n[1] + l.push + (l.range?.max ?? 0)], [0, 0]);
  const left = [Math.max(0, hpMax - taken[1]), Math.max(0, hpMax - taken[0])];
  const add = (ls: { range: Range3 | null; push: number }[]) => ls.reduce((n, l) => ({ min: n.min + l.push + (l.range?.min ?? 0), max: n.max + l.push + (l.range?.max ?? 0), avg: n.avg + l.push + (l.range?.avg ?? 0) }), { min: 0, max: 0, avg: 0 });
  const fmt = (r: { min: number; max: number }) => (r.min === r.max ? `${r.min}` : `${r.min} ${t("poutchTo")} ${r.max}`);
  /** Its cost now: some summons cost more when the same one is already there. */
  const costOf = (s: SimSpell) => s.ap + (s.summon?.dearer ? allies.filter((a) => a.creature.id === s.summon!.rows[0].id).length : 0);
  const ownCasts = casts.filter((c) => c.by === who);
  const limit = (s: SimSpell, onTarget = true) => limitOf({ ...s, ap: costOf(s) }, { ap, turn, casts: ownCasts, onTarget });
  const others = [...everyone.filter((b) => b.n !== who).map((b) => key(b.at)), key(dummy)];
  // Everybody hides what stands behind.
  const screens = new Set([...walls, ...others]);
  const canReach = (s: SimSpell, c: Cell): Reach => (same(c, self) && s.range.min === 0 ? "ok" : walls.has(key(c)) ? "sight" : reach({ ...s.range, max: maxOf(s) }, self, c, screens));
  const inHit = (h: Hit, aim: Cell, c: Cell) => inZone(h.shape, h.p1, h.p2, self, aim, c);
  const blocked = screens;
  const places: Places = { me, dummy, walls, field, ...trail, traps, allies: allies.map(({ n, at: cell, before }) => ({ n, at: cell, before })) };
  const seen = seenBy(who, places);
  /** The summons, where a movement left them. */
  const shifted = (list: Ally[], end: Moved) => list.map((a) => { const b = end.allies.find((x) => x.n === a.n); return b ? { ...a, at: b.at, before: b.before } : a; });
  const room = sheet.summons + total(bonusOf(active, 0), "summons") - slotsUsed(allies);
  /** What a summoning spell does on this cell, once `end` is where everyone stands. */
  const births = (s: SimSpell, aim: Cell, end: { me: Cell; dummy: Cell; list: Ally[] }) =>
    s.summon && plan(s.summon.rows, self, aim, standing(end.list, turn), (c) => walls.has(key(c)) || same(c, end.me) || same(c, end.dummy) || end.list.some((a) => same(a.at, c)), room, field);
  const isTrapped = (c: Cell) => traps.some((l) => covers(l, c));
  // On foot, the way goes around the traps, unless one of them is where the player wants to go.
  const onFoot = new Set([...blocked, ...field.cells.filter(isTrapped).map(key)]);
  const steps = (c: Cell) => walk(self, c, isTrapped(c) && !blocked.has(key(c)) ? new Set([...onFoot].filter((k) => k !== key(c))) : onFoot, mp, field);
  const within = (z: Zone | undefined, aim: Cell, c: Cell) => !z || inZone(z.shape, z.p1, z.p2, self, aim, c);
  /** A spell cast on oneself goes off wherever the board is touched, unless a friend it can reach is touched. */
  const aimOf = (s: SimSpell, c: Cell) => (!selfOnly(s) || (s.range.max > 0 && !same(c, self) && bodyAt(c) && canReach(s, c) === "ok") ? c : self);
  /** Why a cast on this cell is refused, or null. */
  const refusal = (s: SimSpell, c: Cell) => {
    if (!isUsable(s)) return s.weapon ? "noweapon" as const : "nosim" as const;
    const lim = limit(s, same(c, dummy));
    if (lim) return lim;
    const r = canReach(s, c);
    if (r !== "ok") return r;
    if (s.needs && (s.needs === "changed") !== !!ally?.changed) return "state" as const;
    if (s.status === "summon") {
      const b = births(s, c, { me, dummy, list: allies });
      if (b === null) return "occupied" as const;
      if (typeof b === "string") return b;
    }
    if (s.status === "gift" && !everyone.some((b) => b.n !== who && s.gifts.some((g) => within(g.zone, c, b.at)))) return "noally" as const;
    if (s.trap && (bodyAt(c) || same(c, dummy))) return "occupied" as const;
    if (s.trap && traps.some((l) => same(l.at, c))) return "trapped" as const;
    const kinds = new Set(s.moves.map((m) => m.kind));
    if (kinds.has("throw") && !kinds.has("carry") && !trail.carried) return "carry" as const;
    // A jump needs a free cell, unless the spell does something else with whoever stands there.
    if (((same(c, dummy) && !trail.carried) || (bodyAt(c) && !same(c, self))) && s.moves.some((m) => m.kind === "jump" && m.shape !== 108) && !kinds.has("swap") && !kinds.has("mirror")) return "occupied" as const;
    return null;
  };
  /** Cells a trap laid on `aim` would reach. */
  const hurts = (k: TrapKind, aim: Cell, c: Cell) => k.effects.some((e) => { const z = e.do === "hit" ? e.hit : e.do === "move" ? e.move : e.zone; return inZone(z.shape, z.p1, z.p2, aim, aim, c); });
  const swept = (s: SimSpell, aim: Cell, c: Cell) => s.hits.some((h) => inHit(h, aim, c));

  const remember = () => setPast([{ me, dummy, trail, turn, spent, active, log, traps, allies }, ...past].slice(0, 30));
  const sound = (x: Sound) => { if (!muted) playSound(x); };
  const show = (f: Omit<Fx, "id">) => {
    setFx((old) => ({ id: (old?.id ?? 0) + 1, ...f }));
    sound(soundOf(f));
  };
  const pick = (id: number | null) => { setSel(id); setPinned(null); };
  const act = (n: number) => { setWho(n); pick(null); setFamily("all"); };
  const undo = () => {
    setQueue([]);
    const [last, ...older] = past;
    if (!last) return;
    setMe(last.me); setDummy(last.dummy); setTrail(last.trail); setTurn(last.turn); setSpent(last.spent); setActive(last.active); setLog(last.log); setTraps(last.traps); setAllies(last.allies);
    if (who && !last.allies.some((a) => a.n === who)) act(0);
    setPast(older);
    setFx(null);
  };
  /** The traps set off, with what each one deals. `lost`: life the dummy lost just before. */
  const chainOf = (end: Moved, lost = 0) => {
    const hit = trapHits(end.sprung, myAtk, tgt, { left: (left[0] + left[1]) / 2 - lost, full: hpMax });
    return end.sprung.map((sprung, i) => ({ sprung, ...hit[i] }));
  };
  type Chain = ReturnType<typeof chainOf>;
  /** Adds the traps that went off to the journal, and puts everyone where they end up. */
  const settle = (end: Moved, chain: Chain, lines: Line[], next: Active[], after: Ally[] = shifted(allies, end)) => {
    const list = chain.reduce<Line[]>((l, { sprung, ...deals }) => {
      const of = spellById.get(sprung.trap.spell);
      return [{ kind: "trap", n: l.length + 1, turn, name: of?.name[en] ?? "", img: of?.img ?? "", sprung, ...deals, el: trapEl(sprung.trap.kind, myAtk), bonus: active, edge: false }, ...l];
    }, lines);
    const still = (n: number) => n === 0 || after.some((a) => a.n === n);
    // Those who left without anybody taking their number.
    const leaving = allies.filter((a) => !after.some((b) => b.n === a.n || b.under?.n === a.n));
    setLog([...goneLines(leaving.map((a) => ({ name: nameOfAlly(a), img: imgOf(a), into: a.under ? a.under.creature.name[en] : null })), list.length, turn), ...list]);
    setAllies(after);
    if (!still(who)) act(0);
    setActive([...next.filter((a) => still(a.who)), ...chain.flatMap(({ sprung: { taken, trap } }): Active[] => (taken ? [{ who: 0, stat: "taken", value: taken.n, turns: taken.turns, wait: 0, spell: trap.spell, n: 0 }] : []))]);
    setMe(end.me);
    setDummy(end.dummy);
    setTraps(end.traps);
    setTrail({ meBefore: end.meBefore, dummyBefore: end.dummyBefore, carried: end.carried });
  };
  /** The number that flies over the dummy when only traps hit it. */
  const showChain = (end: Moved, chain: Chain) => {
    if (!chain.length) return;
    const all = add(chain);
    const kind = (chain.find((c) => c.range) ?? chain[0]).sprung.trap.kind;
    show({ from: chain[0].sprung.trap.at, to: end.dummy, color: trapColor(kind, myAtk), hit: all.max > 0, melee: true, el: trapEl(kind, myAtk), kind: all.max > 0 ? "hit" : "trap", text: all.max > 0 ? `≈ −${all.avg}` : null, ...(all.min !== all.max ? { sub: fmt(all) } : {}) });
  };
  /** What a cast on `aim` does: damage on the dummy when it stands in the zone, then who ends up where. */
  const strike = (s: SimSpell, aim: Cell) => {
    // A caster who jumps in before the damage strikes from beside the target.
    const first = play(s.moves.filter((m) => m.before), seen, aim);
    const after = play(s.moves, seen, aim);
    const end = seenByPlayer(who, after);
    const melee = dist(first.me, first.dummy) <= 1;
    const by = { melee, weapon: !!s.weapon, away: dist(aim, dummy), base: total(bonus, "base", s.id) };
    const hits = s.hits.filter((h) => inHit(h, aim, dummy));
    const range = spellHit(hits, s.status === "random", atk, tgt, by);
    const crit = spellHit(s.crit.filter((h) => inHit(h, aim, dummy)), s.status === "random", atk, tgt, { ...by, crit: true });
    const push = pushHit(end.crash, atk, tgt);
    const born = births(s, aim, { me: end.me, dummy: end.dummy, list: shifted(allies, end) });
    return { end, self: after.me, born: born && typeof born !== "string" ? born : null, push, chain: chainOf(end, (range?.avg ?? 0) + push), melee, range, crit, edge: !!range && !same(aim, dummy) && !s.weapon && !s.flat, el: hits[0] ? elementOf(hits[0].el, atk.chars) : null };
  };

  const cast = (s: SimSpell, aim: Cell) => {
    const onTarget = same(aim, dummy);
    const why = refusal(s, aim);
    if (why) return show({ from: self, to: aim, color: "#b45309", text: t(`poutchWhy_${why}`), hit: false, melee: false, el: null, kind: "hit", refused: true });
    remember();
    const cost = costOf(s);
    const by = { by: who, ...(ally ? { ally: { creature: ally.creature, bonus: ally.bonus } } : {}) };
    if (s.trap) {
      setTraps([...traps, { n: Math.max(0, ...traps.map((l) => l.n)) + 1, spell: s.id, at: aim, kind: s.trap }]);
      setSpent({ ...spent, ap: spent.ap + cost });
      setLog([{ kind: "cast", n: log.length + 1, name: s.name[en], img: s.img, spell: s.id, turn, onTarget, ap: cost, melee: false, range: null, crit: null, color: null, el: null, edge: false, bonus: active, gave: [], push: 0, crash: 0, moved: { swapped: false, dummy: 0, me: 0, held: null }, from: me, aim, to: dummy, laid: true, ...by }, ...log]);
      return show({ from: me, to: aim, color: trapColor(s.trap, myAtk), text: null, hit: false, melee: false, el: null, kind: "trap" });
    }
    const { end, self: landed, born, push, chain, melee, range, crit, edge, el } = strike(s, aim);
    const color = el && EL_COLOR[el];
    const threw = trail.carried && !end.carried;
    // A longer range that comes with carrying goes once the target is thrown.
    const gave = threw ? [] : bonusesOf(s, who, everyone, dummy, (b, c) => within(b.zone, aim, c));
    const swapped = !same(self, dummy) && same(landed, dummy) && same(end.dummy, self);
    const moved: Moves = { swapped, dummy: swapped || threw || end.carried ? 0 : dist(dummy, end.dummy), me: swapped ? 0 : dist(self, landed), held: threw ? "thrown" : end.carried && !trail.carried ? "carried" : null };
    const line: Shot = { kind: "cast", n: log.length + 1, name: s.name[en], img: s.img, spell: s.id, turn, onTarget, ap: cost, melee, range, crit, color, el, edge, bonus: active, gave, push, crash: end.crash, moved, from: self, aim, to: dummy, ...by, ...(born ? { born: { name: nameOfAlly({ creature: born.creature, spell: s.id }), count: born.put.length } } : {}) };
    if (!ally) setSpent({ ...spent, ap: spent.ap + cost });
    let list = shifted(allies, end).map((a) => (a.n === who ? { ...a, spent: { ...a.spent, ap: a.spent.ap + cost }, ...(s.id === MUTATION ? { changed: true as const } : {}) } : a));
    if (s.clears) list = leave(list, list.map((a) => a.n));
    if (born) list = arrive(list, born, { spell: s.id, turn, bonus: bonusOf(active, 0), summoning: s.summon! });
    if (s.dies) list = leave(list, [who]);
    const next = stack(active.filter((a) => !(a.once && range) && !(threw && a.stat === "reach" && a.of === a.spell)), gave, s);
    settle(end, chain, [line, ...log], next, list);
    const displaced = swapped || moved.dummy > 0 || moved.me > 0 || moved.held !== null;
    const more = add(chain);
    if (!range && !push && more.max > 0) return showChain(end, chain);
    show({
      from: self, to: range || push ? dummy : displaced && !born ? landed : aim, color: color ?? (range || push ? "#a7a196" : born ? ALLY_COLOR : gave.length ? "#16a34a" : "#6b7280"), hit: !!range || push > 0, melee, el, kind: range || push ? "hit" : born ? "summon" : gave.length ? "bonus" : "hit",
      text: range ? (edge ? `−${range.max + push + more.max} max` : `≈ −${range.avg + push + more.avg}`) : push ? `≈ −${push + more.avg}` : born ? nameOfAlly({ creature: born.creature, spell: s.id }) : displaced ? null : gave.length ? buffText(gave[0]) : t("poutchNoTarget"),
      ...(range && !edge && range.min !== range.max ? { sub: fmt({ min: range.min + push + more.min, max: range.max + push + more.max }) } : {}),
    });
  };

  /** The fighter who plays walks to a cell. */
  const goTo = (c: Cell) => {
    const n = steps(c);
    if (!n) return;
    remember();
    const end = stepTo(who || "me", c, places);
    const chain = chainOf(end);
    // Steps in a row make one line.
    const last = log[0];
    settle(end, chain, last?.kind === "walk" && last.turn === turn && last.by === who ? [{ ...last, mp: last.mp + n }, ...log.slice(1)] : [{ kind: "walk", n: log.length + 1, turn, mp: n, by: who, name: ally ? nameOfAlly(ally) : "" }, ...log], active, shifted(allies, end).map((a) => (a.n === who ? { ...a, spent: { ...a.spent, mp: a.spent.mp + n } } : a)));
    sound("step");
    showChain(end, chain);
    if (!ally) setSpent({ ...spent, mp: spent.mp + n });
  };
  const tap = (c: Cell, touch: boolean) => {
    setQueue([]);
    if (tool === "wall") {
      if (bodyAt(c) || same(c, dummy)) return;
      const next = new Set(walls);
      if (!next.delete(key(c))) next.add(key(c));
      setWalls(next);
    } else if (tool === "dummy") {
      if (bodyAt(c) || same(c, dummy) || walls.has(key(c))) return;
      remember();
      const end = stepTo("dummy", c, { ...places, carried: false });
      const chain = chainOf(end);
      settle(end, chain, [{ kind: "dummy", n: log.length + 1, turn }, ...log], active);
      showChain(end, chain);
    } else if (spell) {
      const to = aimOf(spell, c);
      // A finger covers the cell it chooses: the first tap shows what the spell would do there, the second casts it.
      if (touch && refusal(spell, to) === null && !(shownAim && same(shownAim, to))) return setPinned(to);
      setPinned(touch ? to : null);
      cast(spell, to);
    } else if (bodyAt(c)) {
      act(bodyAt(c)!.n);
    } else {
      goTo(c);
    }
  };
  // The zone shown: around the place under the finger, or the one it chose, else the dummy when it is in reach, the caster for a spell cast on oneself.
  const looked = aimed ?? (spell ? pinned : null);
  const pointed = tool === "play" && looked && (!spell || ((!selfOnly(spell) || !same(aimOf(spell, looked), self)) && refusal(spell, looked) === null)) ? looked : null;
  const aim = spell ? (selfOnly(spell) ? (pointed ?? self) : (pointed ?? (refusal(spell, dummy) === null ? dummy : null))) : null;
  // What was on the screen before the finger touched it again.
  const shownAim = spell && (selfOnly(spell) ? self : pinned && refusal(spell, pinned) === null ? pinned : refusal(spell, dummy) === null ? dummy : null);
  const expected = spell && aim && tool === "play" ? strike(spell, aim) : null;
  const tint = (c: Cell): Tint | null => {
    if (walls.has(key(c)) || tool !== "play") return null;
    if (spell) {
      if (aim && (spell.trap ? hurts(spell.trap, aim, c) : swept(spell, aim, c))) return "zone";
      if (selfOnly(spell)) return same(aimOf(spell, c), c) ? "range" : null;
      const r = canReach(spell, c);
      return r === "ok" ? "range" : r === "sight" ? "blocked" : null;
    }
    return !same(c, self) && !bodyAt(c) && steps(c) !== null ? "walk" : null;
  };
  // The best turn holds as long as nothing it depends on has changed.
  const fightKey = [log.length, turn, buildId, cls, hpMax, canWalk, JSON.stringify([me, dummy, [...walls], res, active, spent, allies.map((a) => a.at)])].join("|");
  const findBest = () => {
    setBest("busy");
    // Leaves the time to draw "working on it" first.
    setTimeout(() => {
      const own = [...spells, ...(weapon ? [weapon] : [])];
      const state = { places, active, spent: spent.ap, turn, casts: casts.filter((c) => c.by === 0) };
      const s = solver(own, { atk: sheet.atk, ap: sheet.ap, range: sheet.range, crit: sheet.crit }, { ...tgt, taken: 0 }, sheet.atk.level ?? 200);
      setBest({ key: fightKey, turn: canWalk && !trail.carried ? s.walking(state, Math.max(0, stateOf(null).mp)) : s.here(state) });
    }, 30);
  };
  const found = best !== null && best !== "busy" && best.key === fightKey ? best.turn : null;
  const playBest = (b: Best) => {
    act(0);
    setTool("play");
    setOpen(null);
    setQueue([...(b.mp ? [{ walk: b.from }] : []), ...b.steps.map((x) => ({ cast: x.spell }))]);
  };
  const playNext = () => {
    const [step, ...rest] = queue;
    setQueue(rest);
    if (!step || who) return;
    if ("walk" in step) return goTo(step.walk);
    pick(step.cast.id);
    cast(step.cast, selfOnly(step.cast) ? me : dummy);
  };
  const endTurn = () => {
    setQueue([]);
    setPinned(null);
    sound("turn");
    remember();
    setTurn(turn + 1);
    setSpent({ ap: 0, mp: 0 });
    const later = nextTurn(active);
    // While such a bonus lasts, the summons of the player leave at each turn.
    const cleared = later.some((a) => byId.get(a.spell)?.clears) ? leave(allies, allies.map((a) => a.n)) : allies;
    const { allies: list, gone } = nextRound(cleared, turn + 1);
    const lines = [...allies.filter((a) => !cleared.includes(a)).map((a) => ({ ally: a, into: a.under?.creature ?? null })), ...gone];
    setLog([...goneLines(lines.map(({ ally: a, into }) => ({ name: nameOfAlly(a), img: imgOf(a), into: into?.name[en] ?? null })), log.length, turn + 1), ...log]);
    setAllies(list);
    setActive(later.filter((a) => a.who === 0 || list.some((x) => x.n === a.who)));
    if (who) act(0);
  };
  const dismiss = (a: Ally) => {
    remember();
    settle({ ...stepTo("me", me, places) }, [], log, active, leave(allies, [a.n]));
  };
  const restart = (on = arena) => {
    setQueue([]);
    setTurn(1);
    setSpent({ ap: 0, mp: 0 });
    setActive([]);
    setLog([]);
    setFx(null);
    setPast([]);
    setMe(on?.me ?? START_ME);
    setDummy(on?.dummy ?? START_DUMMY);
    setTrail(NO_TRAIL);
    setTraps([]);
    setAllies([]);
    if (who) act(0);
  };
  /** Another map is another fight: everyone goes to their starting cell. */
  const chooseArena = (id: number | null) => {
    const next = ARENAS.find((a) => a.id === id) ?? null;
    setOpen(null);
    setArenaId(id);
    setWalls(next?.walls ?? new Set());
    setAimed(null);
    setPinned(null);
    setTool("play");
    restart(next);
  };
  /** The build a class starts with: one that lets it summon, when that is what it does. */
  const firstBuild = (slug: string) => {
    const open = OFFICIAL.filter((b) => !b.cls);
    const needs = spellsOf(cat.classBySlug.get(slug)?.i ?? 0).some((s) => !s.common && s.summon?.rows.some((x) => creatureOf(x.id, x.rank)?.slot));
    return (OFFICIAL.find((b) => b.cls === slug) ?? (needs ? open.find((b) => sheetOf(b, cat).summons >= 3) : undefined) ?? open[0])?.id ?? "";
  };
  const chooseBuild = (id: string) => {
    setBuildId(id);
    const b = builds.get(id);
    if (b?.cls && b.cls !== cls) {
      setCls(b.cls);
      setTraps([]);
      setAllies([]);
      act(0);
    }
    setSpent({ ap: 0, mp: 0 });
  };

  const wearList = (text: string): Pasted => {
    const { build: made, ...read } = pastedBuild(text, cat, cls, t("poutchPastedName"));
    if (!made) return read;
    setPasted({ build: made, read });
    setBuildId(PASTED);
    setSpent({ ap: 0, mp: 0 });
    return read;
  };
  const keepList = () => {
    if (!pasted) return;
    const kept: Build = { ...pasted.build, id: newId(), cls, at: new Date().toISOString() };
    updateSaved((cur) => [kept, ...cur].slice(0, 60));
    setBuildId(kept.id);
    setPasted(null);
    setOpen(null);
    toast(t("savedInBuildsToast"));
  };

  const thisTurn = casts.filter((l) => l.turn === turn && l.by === 0);
  const round = strikes.filter((l) => l.turn === turn && (l.range || l.push));
  // The other build plays the same casts, but strikes with its own weapon: nothing when that one does not reach.
  const theirWeapon = (l: Shot) => (otherWeapon && reach(otherWeapon.range, l.from, l.aim, walls) === "ok" ? otherWeapon : null);
  const replay = (s: Sheet) => add(round.map((l) => {
    if (l.kind === "trap") return trapHits([l.sprung], boosted(s.atk, bonusOf(l.bonus, 0)), { ...tgt, taken: l.before.taken }, { left: l.before.left, full: hpMax })[0];
    const sp = l.spell < 0 ? theirWeapon(l) : byId.get(l.spell);
    const lands = sp?.hits.filter((h) => inZone(h.shape, h.p1, h.p2, l.from, l.aim, l.to));
    const bonuses = bonusOf(l.bonus, l.by);
    const them = boosted(l.ally ? worthOf(l.ally.creature, summonerOf(s, l.ally.bonus)).atk : s.atk, bonuses);
    const on = { ...tgt, taken: total(l.bonus, "taken") };
    return { push: pushHit(l.crash, them, on), range: sp && lands ? spellHit(lands, sp.status === "random", them, on, { melee: l.melee, weapon: !!sp.weapon, away: dist(l.aim, l.to), base: total(bonuses, "base", sp.id) }) : null };
  }));
  const mine = add(round);
  const theirs = otherSheet ? replay(otherSheet) : null;
  const theirAp = thisTurn.reduce((n, l) => n + (l.spell < 0 ? (theirWeapon(l)?.ap ?? 0) : l.ap), 0);
  const struck = round.some((l) => l.kind === "cast" && l.spell < 0);
  const nameOf = (id: number) => byId.get(id)?.name[en] ?? "";
  const shown = ally ? creatureSpellsOf(ally.creature.spells).filter((s) => family === "all" || familiesOf(s).includes(family)) : spells.filter((s) => s.common === (tab === "common") && (family === "all" ? showAll || isUsable(s) : familiesOf(s).includes(family))).sort((a, b) => a.level - b.level);
  const hidden = spells.filter((s) => s.common === (tab === "common") && !isUsable(s)).length;
  const lays = !ally && spells.some((s) => s.trap);
  const families = (["all", "hit", "bonus", "move", ...(lays ? ["trap" as const] : []), ...(ally ? [] : ["summon" as const, "common" as const])] as const);
  const classOpts = cat.classes.map((c) => ({ slug: c.s, name: classLabel(c, lang), img: c.img }));
  const num = (v: string, max = 9999) => Math.max(-max, Math.min(max, Math.round(Number(v)) || 0));
  function buffText(b: { stat: BuffStat; value: number }) { return `+${b.value}${PERCENT.has(b.stat) ? " %" : ""} ${t(`poutchBuff_${b.stat}`)}`; }
  const whenText = (b: { turns: number; wait: number }) => (b.wait > 0 ? t("poutchIn", { n: b.wait }) : turnsText(b.turns));
  const turnsText = (n: number) => (n < 0 ? t("poutchWholeFight") : n === 0 ? t("poutchThisTurn") : t("poutchTurns", { n }));
  // A jump aims at a free cell: the button that casts on the dummy has no use then.
  const toCell = !!spell && (!!spell.trap || spell.status === "summon" || spell.status === "gift" || refusal(spell, dummy) === "occupied");
  const why = !spell ? null : toCell ? (limit(spell, false) ?? (spell.status === "summon" && spell.summon!.rows[0].over.length === 0 && (creatureOf(spell.summon!.rows[0].id, spell.summon!.rows[0].rank)?.slot ?? 0) > Math.max(0, room) ? "summons" as const : null)) : refusal(spell, selfOnly(spell) ? self : dummy);
  const preview = spell && spell.hits.length ? spellHit(spell.hits, spell.status === "random", atk, tgt, { melee: dist(self, dummy) <= 1, weapon: !!spell.weapon, base: total(bonus, "base", spell.id) }) : null;
  const previewCrit = spell && spell.crit.length ? spellHit(spell.crit, spell.status === "random", atk, tgt, { melee: dist(self, dummy) <= 1, crit: true, weapon: !!spell.weapon, base: total(bonus, "base", spell.id) }) : null;
  // On the trap itself, with the life the dummy has now.
  const trapPreview = spell?.trap ? trapHits([{ hits: spell.trap.effects.flatMap((e) => (e.do === "hit" && inZone(e.hit.shape, e.hit.p1, e.hit.p2, self, self, self) ? [e] : [])), melee: dist(self, dummy) <= 1, away: 0, crash: 0, taken: null }], myAtk, tgt, { left: (left[0] + left[1]) / 2, full: hpMax })[0].range : null;
  /** What a creature is worth, its spells included. */
  const creatureFacts = (c: Creature, given: Active[]) => {
    const w = worthOf(c, summonerOf(sheet, given));
    const own = creatureSpellsOf(c.spells);
    const lines = c.double ? [] : ([["str", w.atk.chars.earth], ["int", w.atk.chars.fire], ["cha", w.atk.chars.water], ["agi", w.atk.chars.air], ["power", w.atk.power], ["dmg", w.atk.damage]] as const).filter(([, n]) => n > 0 && own.some((s) => s.hits.length));
    return (
      <>
        <p className="flex flex-wrap gap-x-3 gap-y-1 text-sm"><StatText k="vit">{w.life} {t("poutchHp")}</StatText><StatText k="ap">{w.ap} {t("stat.ap")}</StatText><StatText k="mp">{w.mp} {t("stat.mp")}</StatText></p>
        {lines.length > 0 && <p className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">{lines.map(([k, n]) => <StatText key={k} k={k}>{n} {t(`poutchBuff_${k}`)}</StatText>)}</p>}
        {own.length > 0 && (
          <ul className="flex flex-wrap gap-x-3 gap-y-1 text-xs">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {own.map((s) => <li key={s.id} className="flex items-center gap-1.5"><img src={s.img} alt="" width={24} height={24} loading="lazy" className="size-6 rounded" />{s.name[en]}</li>)}
          </ul>
        )}
      </>
    );
  };
  const buildOptions = (
    <>
      {pasted && <option value={PASTED}>{pasted.build.name}</option>}
      {saved.length > 0 && <optgroup label={t("myBuilds")}>{saved.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</optgroup>}
      <optgroup label={t("poutchOurBuilds")}>{OFFICIAL.filter((b) => !b.cls || b.cls === cls).map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</optgroup>
    </>
  );

  const totals = roundTotals(strikes, turn);
  const topRound = Math.max(1, ...totals.map((x) => x.avg));
  const roundBars = (
    <ol className="space-y-1.5 text-[13px]">
      {totals.map((x) => (
        <li key={x.turn}>
          <p className="flex justify-between gap-3"><span className="text-muted-foreground">{t("poutchRound", { n: x.turn })}</span><b className="tabular-nums">{x.avg ? `≈ ${x.avg}` : 0}</b></p>
          <span className="mt-0.5 block h-1.5 overflow-hidden rounded-full bg-white/10" aria-hidden><span className="block h-full rounded-full bg-info transition-[width] duration-500" style={{ width: `${(x.avg / topRound) * 100}%` }} /></span>
        </li>
      ))}
    </ol>
  );
  const journal = (
    <>
      {log.length === 0 ? (
            <p className="mt-1 text-sm text-muted-foreground">{t("poutchLogEmpty")}</p>
          ) : (
            <ol tabIndex={0} aria-label={t("poutchJournal")} aria-live="polite" className="min-h-0 flex-1 overflow-y-auto overscroll-contain text-sm">
              {log.map((l, i) => {
                const shots = l.turn !== log[i - 1]?.turn ? strikes.filter((c) => c.turn === l.turn) : null;
                return (
                  <li key={l.n}>
                    {shots && (
                      <p className="sticky top-0 flex justify-between gap-3 bg-[#160d12] py-1.5 font-semibold">
                        <span>{t("poutchRound", { n: l.turn })}</span>
                        {shots.length > 0 && <span className="tabular-nums">{t("poutchRoundTotal", { ap: shots.reduce((n, c) => n + (c.kind === "cast" && c.by === 0 ? c.ap : 0), 0), n: fmt(add(shots)) })}</span>}
                      </p>
                    )}
                    <div className="flex items-center gap-2.5 border-t border-border/60 py-1.5">
                      {l.kind === "cast" ? (
                        <>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={l.img} alt="" width={32} height={32} className="size-8 shrink-0 rounded-md" />
                          <span className="min-w-0 flex-1 leading-tight">
                            <span className="block truncate font-medium">{l.name}</span>
                            <span className="block text-xs text-muted-foreground">
                              {[l.ally && nameOfAlly({ creature: l.ally.creature, spell: l.spell }), `${l.ap} ${t("stat.ap")}`, l.born && t("poutchBorn", { name: l.born.name, n: l.born.count }), l.laid ? t("poutchTrapLaid") : l.range ? (same(l.aim, l.to) ? null : t("poutchByZone")) : l.born || l.gave.length || l.push || l.moved.swapped || l.moved.dummy || l.moved.me || l.moved.held ? null : t("poutchNoTarget"), l.moved.swapped && t("poutchSwapped"), l.moved.held && t(`poutchHeld_${l.moved.held}`), l.moved.dummy > 0 && t("poutchShifted", { n: l.moved.dummy }), l.moved.me > 0 && t(l.by ? "poutchItShifted" : "poutchMeShifted", { n: l.moved.me }), l.push > 0 && t("poutchCrash", { n: l.push }), ...tidy(l.gave).filter((g, k, all) => k === all.findIndex((o) => o.n === g.n)).map((g) => `${buffText(g)} (${whenText(g)})`)].filter(Boolean).join(", ")}
                            </span>
                          </span>
                          {!l.range && l.push > 0 && <b className="flex shrink-0 items-center gap-1.5 tabular-nums"><StatIcon k="pushDmg" />{l.push}</b>}
                          {l.range && (
                            <span className="shrink-0 text-right leading-tight tabular-nums">
                              <b className="flex items-center justify-end gap-1.5">{l.el && <StatIcon k={EL_STAT[l.el]} />}{l.edge ? `${t("poutchUpTo")} ${l.range.max + l.push}` : fmt({ min: l.range.min + l.push, max: l.range.max + l.push })}</b>
                              {l.crit && !l.edge && <span className="block text-xs text-muted-foreground">{t("poutchCritShort", { n: fmt(l.crit) })}</span>}
                            </span>
                          )}
                        </>
                      ) : l.kind === "trap" ? (
                        <>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={l.img} alt="" width={32} height={32} className="size-8 shrink-0 rounded-md ring-2 ring-mustard" />
                          <span className="min-w-0 flex-1 leading-tight">
                            <span className="block truncate font-medium">{l.name}</span>
                            <span className="block text-xs text-muted-foreground">
                              {[t(`poutchTrapBy_${typeof l.sprung.by === "number" ? "ally" : l.sprung.by}`), l.sprung.went > 0 && t("poutchShifted", { n: l.sprung.went }), l.sprung.meWent > 0 && t("poutchMeShifted", { n: l.sprung.meWent }), l.push > 0 && t("poutchCrash", { n: l.push }), l.sprung.mp > 0 && t("poutchTrapMp", { n: l.sprung.mp }), l.sprung.taken && buffText({ stat: "taken", value: l.sprung.taken.n })].filter(Boolean).join(", ")}
                            </span>
                          </span>
                          {(l.range || l.push > 0) && <b className="flex shrink-0 items-center gap-1.5 tabular-nums"><StatIcon k={l.range && l.el ? EL_STAT[l.el] : "pushDmg"} />{fmt(add([l]))}</b>}
                        </>
                      ) : l.kind === "gone" ? (
                        <>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={l.img} alt="" width={32} height={32} className="size-8 shrink-0 rounded-md opacity-60 grayscale" />
                          <span className="min-w-0 flex-1">{l.into ? t("poutchInto", { name: l.name, into: l.into }) : t("poutchGone", { name: l.name })}</span>
                        </>
                      ) : (
                        <>
                          <span className="grid size-8 shrink-0 place-items-center rounded-md bg-muted">{l.kind === "walk" ? <Footprints className="size-4" aria-hidden /> : <Move className="size-4" aria-hidden />}</span>
                          <span className="min-w-0 flex-1">{l.kind === "walk" ? (l.by ? t("poutchWalkedBy", { name: l.name }) : t("poutchWalked")) : t("poutchDummyMoved")}</span>
                          {l.kind === "walk" && <span className="text-xs text-muted-foreground tabular-nums">{l.mp} {t("stat.mp")}</span>}
                        </>
                      )}
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
          {casts.some((l) => l.edge) && <p className="mt-1 text-xs text-muted-foreground">{t("poutchEdge")}</p>}
    </>
  );
  const TITLES: Record<Open, string> = { gear: t("poutchGear"), map: t("poutchMap"), journal: t("poutchJournal"), setup: t("poutchSetup"), spell: ally && !spell ? nameOfAlly(ally) : t("poutchSpellDetail"), best: t("poutchBest"), compare: t("poutchCompare") };
  const toggle = (k: Open) => setOpen(open === k ? null : k);
  const opener = (k: Open, Icon: LucideIcon, className?: string) => <button type="button" onClick={() => toggle(k)} aria-expanded={open === k} aria-label={TITLES[k]} title={TITLES[k]} className={cn(ICON_BUTTON, className)}><Icon className="size-5" aria-hidden /></button>;
  const help = tool === "play" && spell && pinned && pointed && !selfOnly(spell) ? t("poutchHelpConfirm") : tool === "dummy" ? t("poutchHelpDummy") : tool === "wall" ? t("poutchHelpWall") : spell ? (spell.trap ? t("poutchHelpTrap") : spell.status === "summon" ? t(spell.summon!.rows[0].over.length ? "poutchHelpTree" : "poutchHelpSummon") : spell.status === "gift" ? t("poutchHelpGift") : selfOnly(spell) ? t(allies.length && spell.range.max > 0 ? "poutchHelpSelfOrAlly" : "poutchHelpSelf") : t(!spell.weapon ? "poutchHelpCast" : isUsable(spell) ? "poutchHelpStrike" : "poutchWeaponNoSim")) : t(ally ? "poutchHelpAlly" : "poutchHelpWalk");
  const damage = !expected ? null : expected.edge ? `${add([expected, ...expected.chain]).max} max` : (expected.range || expected.push || expected.chain.some((c) => c.range || c.push)) ? `≈ ${add([expected, ...expected.chain]).avg}` : null;

  return (
    <FullPage label={t("poutchTitle")}>
      <PoutchBoard field={field} insets={{ top: topH, bottom: dockH }} me={me} dummy={dummy} walls={walls} tint={tint} onCell={tap} aim={pointed} carried={trail.carried} who={who} onAlly={tool === "play" && !spell}
            allies={allies.map((a) => ({ n: a.n, at: a.at, img: imgOf(a), label: nameOfAlly(a), object: isObject(a) }))}
            land={expected ? { others: [...expected.end.allies.filter((b) => !allies.some((a) => a.n === b.n && same(a.at, b.at))).map((b) => b.at), ...(expected.born?.put ?? [])], me: same(expected.end.me, me) ? null : expected.end.me, dummy: same(expected.end.dummy, dummy) || expected.end.carried ? null : expected.end.dummy } : null}
            onDummy={tool === "play" && !!spell && !selfOnly(spell) && refusal(spell, dummy) === null}
            onAim={(c) => setAimed((old) => (c && old && same(c, old) ? old : c))}
            traps={[...traps, ...(spell?.trap && aim ? [{ n: 0, at: aim, spell: spell.id, kind: spell.trap }] : [])].map((l) => ({ n: l.n, at: l.at, cells: field.cells.filter((c) => covers(l, c)), color: trapColor(l.kind, myAtk), label: nameOf(l.spell) }))}
            forecast={!expected ? null : expected.edge ? `${add([expected, ...expected.chain]).max} max` : (expected.range || expected.push || expected.chain.some((c) => c.range || c.push)) ? `≈ ${add([expected, ...expected.chain]).avg}` : null}
            cls={cls} sex={(build as Build | null)?.sex ?? "m"} icons={icons} fx={fx} labels={{ board: t("poutchGrid"), me: t("sheetFigure"), whole: t("poutchWholeMap"), close: t("poutchZoom") }} />
      {queue.length > 0 && <NextStep key={queue.length} onStep={playNext} />}

      <header ref={topRef} className="fight-top pointer-events-none absolute inset-x-0 top-0 z-10 flex flex-wrap items-start gap-2 [&>*]:pointer-events-auto">
        <Link href="/dofus" aria-label={t("poutchLeave")} title={t("poutchLeave")} className={cn(ICON_BUTTON, "lg:flex lg:w-auto lg:items-center lg:gap-2 lg:px-4")}><X className="size-5" aria-hidden /><span className="text-sm font-bold max-lg:hidden">{t("poutchLeave")}</span></Link>
        <div className={cn(GLASS, "fight-life flex h-11 min-w-0 items-center gap-3 px-3")}>
          <div className="min-w-0 flex-1 space-y-1">
            <p className="flex items-baseline justify-between gap-x-2 text-xs"><span className="truncate font-semibold">{t("poutchDummy")}</span><span className="whitespace-nowrap tabular-nums">{left[0] === left[1] ? left[0] : fmt({ min: left[0], max: left[1] })} / {hpMax} {t("poutchHp")}</span></p>
            <div className="relative h-2.5 overflow-hidden rounded-full bg-white/15" aria-hidden>
              <span className="absolute inset-y-0 left-0 rounded-full bg-danger/40 transition-[width] delay-200 duration-500" style={{ width: `${(left[1] / hpMax) * 100}%` }} />
              <span className="absolute inset-y-0 left-0 rounded-full bg-danger transition-[width] delay-200 duration-500" style={{ width: `${(left[0] / hpMax) * 100}%` }} />
            </div>
          </div>
          <p className="shrink-0 text-center leading-none"><span className="block text-[11px] text-muted-foreground">{t("poutchTurnWord")}</span><b className="text-lg leading-none tabular-nums">{turn}</b></p>
        </div>
        <button type="button" onClick={() => toggle("gear")} aria-expanded={open === "gear"} aria-label={`${t("poutchGear")} : ${info ? classLabel(info, lang) : ""}, ${build?.name ?? t("poutchNoGear")}`} className={cn(GLASS, "fight-gear flex h-11 min-w-0 items-center gap-2 px-2 text-left hover:border-white/50 aria-expanded:border-info")}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {info ? <img src={info.img} alt="" width={28} height={28} className="size-7 shrink-0 object-contain" /> : <Shirt className="size-5" aria-hidden />}
          <span className="min-w-0 flex-1 leading-tight"><b className="block truncate text-[13px]">{info ? classLabel(info, lang) : t("pickClass")}</b><span className="block truncate text-[11px] text-muted-foreground">{build?.name ?? t("poutchNoGear")}</span></span>
          <ChevronDown className="size-4 shrink-0" aria-hidden />
        </button>
        <button type="button" onClick={() => toggle("map")} aria-expanded={open === "map"} aria-label={`${t("poutchMap")} : ${arena ? t("poutchArena", { n: arena.name }) : t("poutchTraining")}`} title={t("poutchMap")} className={ICON_BUTTON}><MapIcon className="size-5" aria-hidden /></button>
        {opener("journal", ScrollText, "xl:hidden")}
        {opener("setup", SlidersHorizontal)}
        <button type="button" onClick={() => { setMute(!muted); setMuted(!muted); if (muted) playSound("bonus"); }} aria-pressed={!muted} aria-label={t("poutchSound")} title={t(muted ? "poutchSoundOff" : "poutchSoundOn")} className={cn(ICON_BUTTON, "aria-pressed:border-white/15")}>{muted ? <VolumeX className="size-5" aria-hidden /> : <Volume2 className="size-5" aria-hidden />}</button>
        <FullScreenButton labels={{ on: t("poutchFullOn"), off: t("poutchFullOff") }} className="max-sm:hidden" />
      </header>

      {hits.length > 0 && (
        <section aria-label={t("poutchByRound")} style={{ top: topH + 8 }} className={cn(GLASS, "absolute right-3 z-10 w-[210px] space-y-2 p-3 max-lg:hidden")}>
          <h2 className="text-sm font-bold">{t("poutchByRound")}</h2>
          {roundBars}
          <button type="button" onClick={() => toggle("compare")} className="h-10 w-full rounded-lg border border-white/20 text-[13px] font-semibold hover:border-white/50">{t("poutchCompare")}</button>
        </section>
      )}

      {/* Not in the bar below: a log that grows must not push the arena up. */}
      <section aria-label={t("poutchJournal")} className={cn(GLASS, "absolute bottom-3 left-3 z-10 flex max-h-[46dvh] min-h-0 w-[17rem] flex-col p-3 max-xl:hidden")}>
        <h2 className="mb-1 flex items-center gap-2 text-sm font-bold"><ScrollText className="size-4" aria-hidden />{t("poutchJournal")}</h2>
        {journal}
      </section>

      <div ref={dockRef} className="fight-dock absolute inset-x-0 bottom-0 z-10">
        <div className="fight-info flex min-h-11 min-w-0 items-center gap-2">
          {spell ? (
            <>
              <button type="button" onClick={() => toggle("spell")} aria-expanded={open === "spell"} aria-label={`${t("poutchSpellDetail")} : ${spell.name[en]}`} className="flex min-h-11 min-w-0 flex-1 items-center gap-2 text-left leading-tight">
                <Info className="size-5 shrink-0 text-info-text" aria-hidden />
                <span className="min-w-0 flex-1"><b className="block truncate text-sm">{spell.name[en]}</b><span className={cn("line-clamp-2 text-xs", why ? "text-mustard-text" : "text-muted-foreground")} aria-live="polite">{why && isUsable(spell) ? t(`poutchWhy_${why}`) : help}</span></span>
              </button>
              {damage && <b className="shrink-0 text-lg whitespace-nowrap text-[#ffb14a] tabular-nums">{damage}</b>}
            </>
          ) : (
            <p className="flex min-w-0 flex-1 items-center gap-2 text-[13px] leading-tight text-muted-foreground" aria-live="polite">
              {ally && <button type="button" onClick={() => toggle("spell")} aria-expanded={open === "spell"} aria-label={nameOfAlly(ally)} className="grid size-11 shrink-0 place-items-center"><Info className="size-5 text-info-text" aria-hidden /></button>}
              {help}
            </p>
          )}
          {tool !== "play" && <button type="button" onClick={() => setTool("play")} className="h-11 shrink-0 rounded-lg border border-white/25 px-3 text-sm font-semibold">{t("poutchDone")}</button>}
        </div>

        <section aria-label={t("poutchSpells")} className="fight-bar min-w-0 space-y-1.5">
          {(ally || allies.some((a) => !isObject(a))) && (
              <div className="flex gap-1.5 overflow-x-auto overscroll-x-contain pb-0.5" role="group" aria-label={t("poutchWho")}>
                {[null, ...allies.filter((a) => a.n === who || !isObject(a))].map((a) => {
                  const s = stateOf(a);
                  const on = who === (a?.n ?? 0);
                  return (
                    <button key={a?.n ?? 0} type="button" aria-pressed={on} onClick={() => { act(a?.n ?? 0); setTool("play"); }} className={cn("flex min-h-11 shrink-0 items-center gap-2 rounded-lg border-2 px-2 text-left text-xs leading-tight", on ? "border-info bg-info/20" : "border-border hover:border-info/60")}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      {(a ? imgOf(a) : info?.img) && <img src={a ? imgOf(a) : info?.img} alt="" width={28} height={28} className="size-7 rounded-full object-cover" />}
                      <span>
                        <b className="block max-w-32 truncate">{a ? nameOfAlly(a) : t("poutchYou")}</b>
                        <span className="flex items-center gap-1.5 tabular-nums text-muted-foreground"><StatIcon k="ap" className="size-3" />{s.ap}<StatIcon k="mp" className="size-3" />{s.mp}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          <div className={cn("flex gap-1 lg:flex", !filters && "hidden")} role="group" aria-label={t("poutchFamily")}>
            {families.map((f) => {
                const on = f === "common" ? tab === "common" : tab === "class" && family === f;
                const mark = f === "all" ? { icon: LayoutGrid, text: "" } : f === "common" ? { icon: BookOpen, text: "" } : MARK[f];
                return (
                  <button key={f} type="button" aria-pressed={on} onClick={() => { setTab(f === "common" ? "common" : "class"); setFamily(f === "common" ? "all" : f); }} className={cn("flex min-h-11 flex-auto flex-col items-center justify-center gap-0.5 rounded-lg border px-0 text-[10px] leading-none min-[390px]:text-[11px] sm:min-h-9 lg:flex-none sm:flex-row sm:gap-1.5 sm:px-1.5 sm:text-sm lg:px-2", on ? "border-info bg-info/20 font-semibold" : "border-border hover:border-info/60")}>
                    <mark.icon className={cn("size-4 shrink-0", mark.text)} aria-hidden />{t(`poutchFamily_${f}`)}
                  </button>
                );
              })}
          </div>
          <div className="flex gap-1.5">
            <div className="flex min-w-12 shrink-0 flex-col gap-1.5">
              {!ally && <button type="button" disabled={!weapon} aria-pressed={!!weapon && sel === weapon.id} title={weapon?.name[en]}
            aria-label={weapon ? `${t("poutchWeapon")} : ${weapon.name[en]}, ${weapon.ap} ${t("stat.ap")}` : t("poutchNoWeapon")}
            onClick={() => { if (!weapon) return; pick(sel === weapon.id ? null : weapon.id); setTool("play"); }}
            className={cn("relative mb-1.5 flex w-14 shrink-0 flex-col items-center justify-center gap-1 rounded-lg border-2 bg-muted px-0.5 text-center text-[11px] leading-tight", weapon && sel === weapon.id ? "border-info font-semibold ring-2 ring-info/50" : weapon ? "border-border hover:border-info/60" : "border-dashed border-border text-muted-foreground")}>
            {weapon ? (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={weapon.img} alt="" width={44} height={44} className={cn("size-11 object-contain", (!isUsable(weapon) || limit(weapon)) && "opacity-40 grayscale")} />
                {t("poutchWeapon")}
                <span className="absolute top-0 right-0 rounded-bl-md bg-background/90 px-1 text-[11px] leading-4 font-bold tabular-nums">{weapon.ap}</span>
              </>
            ) : t("poutchNoWeapon")}
          </button>}
              <button type="button" onClick={() => setFilters(!filters)} aria-expanded={filters} aria-label={t("poutchFamily")} title={t("poutchFamily")} className="grid h-11 w-11 shrink-0 place-items-center rounded-lg border border-white/20 aria-expanded:border-info lg:hidden"><ListFilter className={cn("size-5", (family !== "all" || tab === "common") && "text-info-text")} aria-hidden /></button>
            </div>
            {ally && !shown.length && <p className="self-center py-3 text-sm text-muted-foreground">{t(ally.creature.spells.length ? "poutchNoneHere" : "poutchPassive")}</p>}
            <ul className="fight-spells grid min-w-0 flex-1 auto-cols-[64px] grid-flow-col grid-cols-none snap-x gap-x-1 gap-y-0.5 overflow-x-auto [scrollbar-color:rgb(255_255_255/.35)_transparent] [scrollbar-width:thin] lg:pb-1 overscroll-x-contain">
            {shown.map((s) => {
              const lim = isUsable(s) ? limit(s) : "no";
              const on = sel === s.id;
              return (
                <li key={s.id} className="snap-start">
                  <button
                    type="button"
                    onClick={() => { pick(on ? null : s.id); setTool("play"); }}
                    aria-pressed={on}
                    aria-label={`${s.name[en]}, ${s.ap} ${t("stat.ap")}`}
                    title={s.name[en]}
                    className={cn("group block h-full w-full rounded-lg pt-0.5 text-center", on ? "bg-info/20" : "hover:bg-muted")}
                  >
                    <span className={cn("relative mx-auto block size-11 overflow-hidden rounded-lg border-2 bg-muted", on ? "border-info ring-2 ring-info/50" : "border-transparent group-hover:border-info/60")}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={s.img} alt="" width={48} height={48} loading="lazy" className={cn("size-full object-cover", lim && "opacity-40 grayscale")} />
                    <span className="absolute right-0 bottom-0 rounded-tl-md bg-background/90 px-1 text-[11px] leading-4 font-bold tabular-nums">{costOf(s)}</span>
                    <span className="absolute top-0 left-0 flex overflow-hidden rounded-br-md text-background" aria-hidden>
                      {familiesOf(s).filter((f) => f !== "hit").map((f) => { const { icon: Icon, bg } = MARK[f]; return <span key={f} className={cn("grid size-4 place-items-center", bg)}><Icon className="size-3" /></span>; })}
                    </span>
                    </span>
                    <span lang={lang} className={cn("mt-0.5 line-clamp-2 h-6 text-[11px] leading-3 break-words hyphens-auto", on ? "font-semibold" : lim ? "text-muted-foreground" : "")}>{s.name[en]}</span>
                  </button>
                </li>
              );
            })}
          </ul>
          </div>
        </section>

        <div className="fight-points flex gap-1.5">
          <span className="flex h-11 flex-1 items-center justify-center gap-1 rounded-lg bg-[#17305c] px-2 text-lg font-extrabold text-white tabular-nums"><StatIcon k="ap" />{ap}<small className="text-[11px]">{t("stat.ap")}</small></span>
          <span className="flex h-11 flex-1 items-center justify-center gap-1 rounded-lg bg-[#174b30] px-2 text-lg font-extrabold text-white tabular-nums"><StatIcon k="mp" />{mp}<small className="text-[11px]">{t("stat.mp")}</small></span>
        </div>

        <div className="fight-turn flex min-w-0 flex-wrap items-center gap-1.5">
          <button type="button" onClick={() => toggle("best")} aria-expanded={open === "best"} aria-label={t("poutchBest")} title={t("poutchBest")} className={cn(ICON_BUTTON, "fight-best gap-2 px-2 text-[13px] leading-tight font-bold")}><Zap className="size-5" aria-hidden /><span className="fight-word">{t("poutchBest")}</span></button>
          <button type="button" onClick={undo} disabled={!past.length} aria-label={t("poutchUndo")} title={t("poutchUndo")} className={cn(ICON_BUTTON, "disabled:opacity-40")}><Undo2 className="size-5" aria-hidden /></button>
          <button type="button" onClick={() => restart()} aria-label={t("poutchReset")} title={t("poutchReset")} className={cn(ICON_BUTTON, "fight-reset")}><RotateCcw className="size-5" aria-hidden /></button>
          <button type="button" onClick={endTurn} className="fight-end btn-press h-11 min-w-0 flex-1 bg-brand px-2 text-sm leading-tight font-bold text-on-brand lg:h-14 lg:basis-full lg:text-lg">{t("poutchEndTurn")}</button>
        </div>
      </div>

      {open && (
        <Panel key={open} title={TITLES[open]} close={t("close")} onClose={() => setOpen(null)}>
          {open === "gear" && (
            <>
              <ClassPicker names label={t("class")} classes={classOpts} value={cls} onChange={(v) => { setCls(v); setTab("class"); setQueue([]); act(0); setActive([]); setTraps([]); setAllies([]); if (build?.cls && build.cls !== v) setBuildId(firstBuild(v)); }} />
              <GearPicker value={buildId} samples={OFFICIAL} cls={cls} options={buildOptions} onChoose={(id) => { chooseBuild(id); setOpen(null); }} onPaste={wearList} pasted={buildId === PASTED && pasted ? pasted.read : null} onSave={keepList} />
              {saved.some((b) => b.id === buildId) && <Link href={`/dofus/la-forge?b=${buildId}`} className="inline-flex min-h-9 items-center text-sm font-medium underline underline-offset-2">{t("poutchBackToBuild")}</Link>}
              {officialArt(cls, (build as Build | null)?.sex ?? "m") && <p className="text-[11px] text-muted-foreground">{t("artCredit")}</p>}
            </>
          )}
          {open === "map" && <ArenaPicker value={arenaId} onChange={chooseArena} />}
          {open === "journal" && (
            <>
              {hits.length > 0 && <section aria-label={t("poutchByRound")} className="space-y-2"><h3 className="text-sm font-bold">{t("poutchByRound")}</h3>{roundBars}</section>}
              <button type="button" onClick={() => setOpen("compare")} className="h-11 w-full rounded-lg border border-white/20 text-sm font-semibold">{t("poutchCompare")}</button>
              {journal}
            </>
          )}
          {open === "compare" && <div className="space-y-3">
          <p className="text-sm text-muted-foreground">{t("poutchCompareHint")}</p>
          <select value={rival} onChange={(e) => setRival(e.target.value)} aria-label={t("poutchCompareWith")} className={FIELD_CLS}>
            <option value="">{t("poutchCompareWith")}</option>
            {buildOptions}
          </select>
          {theirs && otherSheet && round.length === 0 && <p className="text-sm">{t("poutchCompareFirst")}</p>}
          {theirs && otherSheet && round.length > 0 && (() => {
            const top = Math.max(1, mine.avg, theirs.avg);
            const gap = mine.avg ? Math.round((theirs.avg / mine.avg - 1) * 100) : 0;
            return (
              <div className="space-y-2.5 text-sm">
                {[{ id: "a", name: build?.name ?? t("poutchNoGear"), r: mine, on: theirs.avg <= mine.avg }, { id: "b", name: other?.name ?? "", r: theirs, on: theirs.avg >= mine.avg }].map((x) => (
                  <div key={x.id}>
                    <p className="flex justify-between gap-3"><span className="min-w-0 truncate">{x.name}</span><b className="shrink-0 tabular-nums">{fmt(x.r)}</b></p>
                    <span className="mt-1 block h-2 overflow-hidden rounded-full bg-muted" aria-hidden><span className={cn("block h-full rounded-full transition-[width] duration-500", x.on ? "bg-brand" : "bg-muted-foreground/50")} style={{ width: `${(x.r.avg / top) * 100}%` }} /></span>
                  </div>
                ))}
                <p>{gap === 0 ? t("poutchCompareSame") : t(gap > 0 ? "poutchCompareMore" : "poutchCompareLess", { n: Math.abs(gap) })}</p>
                {struck && <p className="text-muted-foreground">{t("poutchCompareWeapon")}</p>}
                {otherSheet.ap + gained("ap") < theirAp && <p className="text-mustard-text">{t("poutchCompareAp", { have: otherSheet.ap, need: theirAp })}</p>}
              </div>
            );
          })()}
        </div>}
          {open === "best" && <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <div className="min-w-0 flex-1 basis-48">
                                <p className="text-xs text-muted-foreground">{t("poutchBestHint")}</p>
              </div>
              <button type="button" onClick={findBest} disabled={best === "busy" || queue.length > 0} className="btn-press h-11 shrink-0 bg-brand px-4 text-sm font-bold text-on-brand disabled:opacity-40">{t(best === "busy" ? "poutchBestBusy" : "poutchBestFind")}</button>
            </div>
            <label className="flex min-h-9 items-center gap-2 text-sm"><input type="checkbox" checked={canWalk} onChange={(e) => setCanWalk(e.target.checked)} className="size-4" /> {t("poutchBestWalk")}</label>
            <div aria-live="polite">
              {found && !found.steps.length && <p className="text-sm">{t("poutchBestNone")}</p>}
              {found && found.steps.length > 0 && (
                <div className="space-y-2">
                  <ol className="space-y-1.5 text-sm">
                    {found.mp > 0 && (
                      <li className="flex items-center gap-2.5"><span className="grid size-8 shrink-0 place-items-center rounded-md bg-muted"><Footprints className="size-4" aria-hidden /></span><span className="flex-1">{t("poutchBestMove")}</span><span className="text-xs text-muted-foreground tabular-nums">{found.mp} {t("stat.mp")}</span></li>
                    )}
                    {found.steps.map((x, i) => (
                      <li key={i} className="flex items-center gap-2.5">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={x.spell.img} alt="" width={32} height={32} className="size-8 shrink-0 rounded-md object-contain" />
                        <span className="min-w-0 flex-1 leading-tight"><span className="block truncate font-medium">{x.spell.name[en]}</span><span className="text-xs text-muted-foreground">{x.spell.ap} {t("stat.ap")}</span></span>
                        <b className="shrink-0 tabular-nums">{x.damage > 0 ? `≈ ${Math.round(x.damage)}` : t("poutchBestBoost")}</b>
                      </li>
                    ))}
                  </ol>
                  <div className="flex items-center justify-between gap-3 border-t border-border pt-2">
                    <p className="leading-tight"><b className="block text-lg tabular-nums">≈ {found.damage}</b><span className="text-xs text-muted-foreground">{t("poutchBestTotal", { ap: found.ap })}</span></p>
                    <button type="button" onClick={() => playBest(found)} className="h-11 shrink-0 rounded-lg border-2 border-brand px-4 text-sm font-bold hover:bg-brand/15">{t("poutchBestPlay")}</button>
                  </div>
                </div>
              )}
            </div>
            <p className="text-xs text-muted-foreground">{t("poutchBestNote")}</p>
          </div>}
          {open === "spell" && (
            <>
              {ally && !spell && (
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={imgOf(ally)} alt="" width={48} height={48} className="size-12 shrink-0 rounded-full object-cover" />
                <h3 className="min-w-0 flex-1 leading-tight font-bold">{nameOfAlly(ally)}</h3>
                <button type="button" onClick={() => { setOpen(null); dismiss(ally); }} className="h-11 shrink-0 rounded-lg border border-border px-3 text-sm hover:bg-muted">{t("poutchDismiss")}</button>
              </div>
              {creatureFacts(ally.creature, bonusOf(ally.bonus, 0))}
              <p className="text-xs text-muted-foreground">{t("poutchSummonNote")}</p>
            </div>
          )}
              {spell && (
            <div className="space-y-3">
              <div className="flex items-start gap-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={spell.img} alt="" width={48} height={48} className="size-12 shrink-0 rounded-lg" />
                <div className="min-w-0 flex-1">
                  <h3 className="leading-tight font-bold">{spell.name[en]}</h3>
                  <p className="text-xs text-muted-foreground">
                    {[
                      `${costOf(spell)} ${t("stat.ap")}`,
                      selfOnly(spell) && !(allies.length && spell.range.max > 0) ? t("poutchSelf") : t("poutchSpellRange", { range: spell.range.min === maxOf(spell) ? maxOf(spell) : `${spell.range.min}-${maxOf(spell)}` }),
                      spell.range.line && !selfOnly(spell) && t(spell.range.diagonal ? "poutchInLineDiag" : "poutchInLine"),
                      spell.range.sight === false && !selfOnly(spell) && t("poutchNoSight"),
                      spell.perTurn && t("poutchPerTurn", { n: spell.perTurn }),
                      spell.perTarget && t("poutchPerTarget", { n: spell.perTarget }),
                      spell.cooldown > 0 && t("poutchCooldown", { n: spell.cooldown }),
                    ].filter(Boolean).join(", ")}
                  </p>
                </div>
                {isUsable(spell) && !toCell && (
                  <button type="button" onClick={() => { setOpen(null); cast(spell, selfOnly(spell) ? self : dummy); }} disabled={!!why} className="btn-press h-11 shrink-0 bg-brand px-4 text-sm font-bold text-on-brand disabled:opacity-40">{t(spell.weapon ? "poutchStrike" : "poutchCastShort")}</button>
                )}
              </div>
              {why && isUsable(spell) && <p className="text-sm font-medium text-mustard-text">{t(`poutchWhy_${why}`)}</p>}
              {preview && (
                <dl className="grid grid-cols-2 gap-2 text-sm">
                  <div className="rounded-lg bg-muted/60 p-2"><dt className="text-xs text-muted-foreground">{t("poutchNormal")}</dt><dd className="text-lg leading-tight font-bold tabular-nums">{fmt(preview)}</dd></div>
                  {previewCrit && <div className="rounded-lg bg-muted/60 p-2"><dt className="text-xs text-muted-foreground">{t("poutchCritAt", { n: Math.max(0, Math.min(100, spell.critChance + critNow)) })}</dt><dd className="text-lg leading-tight font-bold tabular-nums">{fmt(previewCrit)}</dd></div>}
                </dl>
              )}
              {spell.hits.length > 0 && (
                <ul className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
                  {spell.hits.map((h, i) => {
                    const el = elementOf(h.el, atk.chars);
                    return (
                      <li key={i} className="flex items-center gap-1.5">
                        <StatIcon k={h.kind === "steal" ? `steal${el[0].toUpperCase()}${el.slice(1)}` : EL_STAT[el]} />
                        {t("poutchBase", { el: t(`poutchEl_${el}`), n: span(h) })}{h.kind === "steal" ? ` (${t("poutchSteal")})` : ""}
                      </li>
                    );
                  })}
                </ul>
              )}
              {spell.trap && (
                <>
                  {trapPreview && <p className="rounded-lg bg-muted/60 p-2 text-xs text-muted-foreground">{t("poutchTrapCentre")}<b className="block text-lg leading-tight tabular-nums text-foreground">{fmt(trapPreview)}</b></p>}
                  <ul className="space-y-0.5 text-sm">
                    {spell.trap.effects.map((e, i) => (
                      <li key={i} className="flex items-start gap-1.5">
                        {e.do === "move" ? <Move className="mt-0.5 size-4 shrink-0 text-info-text" aria-hidden /> : <StatIcon k={e.do === "hit" ? EL_STAT[elementOf(e.hit.el, atk.chars)] : e.do === "mp" ? "mp" : "dmg"} className="mt-0.5" />}
                        <span>
                          {e.do === "hit" ? t("poutchBase", { el: t(`poutchEl_${elementOf(e.hit.el, atk.chars)}`), n: span(e.hit) }) : e.do === "move" ? t(`poutchMove_${e.move.kind}`, { n: e.move.cells }) : e.do === "mp" ? t("poutchTrapMp", { n: e.n }) : buffText({ stat: "taken", value: e.n })}
                          {e.do === "hit" && e.life ? `, ${t(`poutchTrapLife_${e.life}`)}` : ""}
                          {e.do === "hit" && String.fromCharCode(e.hit.shape) !== "P" ? `, ${t(String.fromCharCode(e.hit.shape) === "O" ? "poutchTrapAt" : "poutchTrapWithin", { n: e.hit.p1 })}` : ""}
                        </span>
                      </li>
                    ))}
                  </ul>
                  <p className="text-xs text-muted-foreground">{t("poutchTrapNote", { n: FIELD.filter((c) => covers({ at: START_ME, kind: spell.trap! }, c)).length })}</p>
                  {spell.trap.other && <p className="text-xs text-muted-foreground">{t("poutchTrapOther")}</p>}
                </>
              )}
              {spell.summon && (() => {
                const facts = [...new Map(spell.summon.rows.map((x) => [x.id, creatureOf(x.id, x.rank)])).values()].filter((c): c is Creature => !!c);
                return facts.map((c) => (
                  <div key={c.id} className="space-y-1.5 rounded-lg bg-muted/60 p-2">
                    <p className="text-sm font-semibold">{nameOfAlly({ creature: c, spell: spell.id })}</p>
                    {creatureFacts(c, bonusOf(active, 0))}
                    <p className="text-xs text-muted-foreground">
                      {[c.slot ? t("poutchSlots", { n: c.slot, room: Math.max(0, room) }) : c.bomb ? t("poutchBombSlots") : t("poutchNoSlot"), c.max && t("poutchMax", { n: c.max }), spell.summon!.stays > 0 && t("poutchStays", { n: spell.summon!.stays }),
                        spell.summon!.then && t("poutchThen", { name: creatureOf(spell.summon!.then.id, spell.summon!.then.rank)?.name[en] ?? "", n: spell.summon!.then.turns }), spell.summon!.dearer && t("poutchDearer")].filter(Boolean).join(" ")}
                    </p>
                  </div>
                ));
              })()}
              {spell.gifts.length > 0 && <p className="flex flex-wrap gap-x-3 gap-y-1 text-sm">{spell.gifts.map((b, i) => <StatText key={i} k={ICON[b.stat] ?? b.stat}>{t(ally ? "poutchGiftAlly" : "poutchGift")} {buffText({ stat: b.stat, value: b.min })} ({whenText({ turns: b.duration, wait: b.delay })})</StatText>)}</p>}
              {(spell.dies || spell.clears) && <p className="text-xs text-muted-foreground">{t(spell.dies ? "poutchDies" : "poutchClears")}</p>}
              {spell.buffs.length > 0 && <p className="flex flex-wrap gap-x-3 gap-y-1 text-sm">{tidy(spell.buffs.map((b) => ({ stat: b.stat, value: b.min, turns: b.duration, wait: b.delay, spell: spell.id }))).map((b, i) => <StatText key={i} k={ICON[b.stat] ?? b.stat}>{buffText(b)} ({whenText(b)})</StatText>)}</p>}
              {spell.moves.length > 0 && (
                <ul className="space-y-0.5 text-sm">
                  {spell.moves.map((m, i) => <li key={i} className="flex items-start gap-1.5"><Move className="mt-0.5 size-4 shrink-0 text-info-text" aria-hidden />{t(`poutchMove_${m.kind}`, { n: m.cells })}{m.when ? ` (${t(`poutchMoveWhen_${m.when}`)})` : ""}</li>).filter((_, i) => i === spell.moves.findIndex((m) => m.kind === spell.moves[i].kind && m.cells === spell.moves[i].cells))}
                </ul>
              )}
              {spell.moves.some((m) => m.kind === "push") && <p className="text-xs text-muted-foreground">{t("poutchPushNote")}</p>}
              {previewCrit && atk.critDamage < 0 && <p className="text-xs text-muted-foreground">{t("poutchCritMinus", { n: Math.abs(atk.critDamage) })}</p>}
              {spell.otherMoves && <p className="text-xs text-muted-foreground">{t("poutchOtherMoves")}</p>}
              {spell.hiddenDamage && isUsable(spell) && <p className="text-xs text-muted-foreground">{t("poutchHiddenDamage")}</p>}
              {spell.lineage && <p className="text-xs text-muted-foreground">{t("spellLineage")}</p>}
              {spell.aura && <p className="text-xs text-muted-foreground">{t("poutchAura")}</p>}
              {spell.status === "partial" && <p className="text-xs text-muted-foreground">{t("poutchPartial")}</p>}
              {spell.status === "random" && <p className="text-xs text-muted-foreground">{t("poutchRandom")}</p>}
              {spell.unsureBuffs && <p className="text-xs text-muted-foreground">{t("poutchUnsure")}</p>}
              {spell.hits.some((h) => !zoneKnown(h.shape)) && <p className="text-xs text-muted-foreground">{t("poutchZoneUnknown")}</p>}
              {!!spell.weapon?.others.length && (
                <div className="space-y-1 text-xs text-muted-foreground"><p>{t("poutchWeaponOthers")}</p><EffectList inline meta={cat.meta} effects={spell.weapon.others} lang={lang} /></div>
              )}
              {spell.weapon && spell.status === "no" && <p className="text-sm text-muted-foreground">{t("poutchWeaponNoSim")}</p>}
              {spell.needs === "evolved" && <p className="text-sm text-muted-foreground">{t("poutchEvolved")}</p>}
              {!spell.weapon && spell.status === "no" && <p className="text-sm text-muted-foreground">{spell.text[en]} {t(ally ? "poutchNoSimSummon" : "poutchNoSim")}</p>}
            </div>
          )}
              {active.length > 0 && (
            <ul className="flex flex-wrap gap-1.5" aria-label={t("poutchActive")}>
              {tidy(active).map((a, i) => (
                <li key={i} className="inline-flex items-center gap-1 rounded-full border border-success/50 bg-success/10 px-2.5 py-0.5 text-xs"><StatIcon k={ICON[a.stat] ?? a.stat} className="size-3.5" /><span><b>{buffText(a)}</b>, {a.who && a.stat !== "taken" ? `${nameOfAlly(allies.find((x) => x.n === a.who) ?? allies[0])}, ` : ""}{nameOf(a.spell)}, {whenText(a)}</span></li>
              ))}
            </ul>
          )}
            </>
          )}
          {open === "setup" && (
            <>
              <div className="space-y-3">
          <div className="grid grid-cols-3 gap-1.5" role="group" aria-label={t("poutchMode")}>
            {([["play", Swords], ["dummy", Move], ["wall", BrickWall]] as const).map(([m, Icon]) => (
              <button key={m} type="button" onClick={() => { setTool(m); if (m !== "play") pick(null); setOpen(null); }} aria-pressed={tool === m} className={cn("grid min-h-14 place-items-center gap-1 rounded-lg border px-1 py-1.5 text-xs", tool === m ? "border-info bg-info/15 font-semibold" : "border-border hover:border-info/50")}>
                <Icon className="size-4" aria-hidden /> {t(`poutchTool_${m}`)}
              </button>
            ))}
          </div>
          <label className="grid grid-cols-[1fr_110px] items-center gap-2 text-sm">{t("poutchHpTotal")}
            <input inputMode="numeric" value={hpMax} onChange={(e) => setHpMax(Math.max(1, num(e.target.value, 99999)))} className={cn(FIELD_CLS, "text-right")} />
          </label>
          <label className="grid grid-cols-[1fr_110px] items-center gap-2 text-sm"><StatText k="pushRes">{t("stat.pushRes")}</StatText>
            <input inputMode="numeric" value={res.push} onChange={(e) => setRes({ ...res, push: num(e.target.value, 999) })} className={cn(FIELD_CLS, "text-right")} />
          </label>
          <table className="w-full text-sm">
            <thead><tr className="text-xs text-muted-foreground [&>th]:pb-1 [&>th]:font-normal"><th scope="col" className="text-left">{t("elementsTitle")}</th><th scope="col" className="w-24 text-left">{t("poutchResPct")}</th><th scope="col" className="w-24 pl-2 text-left">{t("poutchResFlat")}</th></tr></thead>
            <tbody>
              {ELS.map((el) => (
                <tr key={el}>
                  <th scope="row" className="py-1 text-left font-medium"><span className="flex items-center gap-2"><StatIcon k={EL_STAT[el]} />{t(`poutchEl_${el}`)}</span></th>
                  <td><input inputMode="numeric" aria-label={`${t(`poutchEl_${el}`)}, ${t("poutchResPct")}`} value={res.pct[el]} onChange={(e) => setRes({ ...res, pct: { ...res.pct, [el]: num(e.target.value, 100) } })} className={cn(FIELD_CLS, "h-9 text-right")} /></td>
                  <td className="pl-2"><input inputMode="numeric" aria-label={`${t(`poutchEl_${el}`)}, ${t("poutchResFlat")}`} value={res.flat[el]} onChange={(e) => setRes({ ...res, flat: { ...res.flat, [el]: num(e.target.value, 999) } })} className={cn(FIELD_CLS, "h-9 text-right")} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
              {hidden > 0 && !ally && (
            <label className="flex items-center gap-2 text-sm text-muted-foreground">
              <input type="checkbox" checked={showAll} onChange={(e) => setShowAll(e.target.checked)} className="size-4" /> {t("poutchShowAll", { n: hidden })}
            </label>
          )}
              <ul className="grid gap-1.5 text-[13px] text-muted-foreground" aria-label={t("poutchLegend")}>
                {([["walk", "poutchLegendWalk"], ["range", "poutchLegendRange"], ["blocked", "poutchLegendBlocked"], ["zone", "poutchLegendZone"]] as const).map(([k, text]) => (
                  <li key={k} className="flex items-center gap-2"><svg viewBox="0 0 44 22" className="h-4 w-8 shrink-0" aria-hidden><path d="M22 0L44 11L22 22L0 11Z" fill="#d2b68b" /><path d="M22 0L44 11L22 22L0 11Z" fill={FILL[k]} /></svg>{t(text)}</li>
                ))}
              </ul>
              <button type="button" onClick={() => { restart(); setOpen(null); }} className="flex h-11 w-full items-center justify-center gap-2 rounded-lg border border-white/20 text-sm font-semibold"><RotateCcw className="size-4" aria-hidden />{t("poutchReset")}</button>
              <p className="rounded-lg bg-mustard/15 px-3 py-2 text-xs">{t("poutchProvisionalNote")}</p>
              <p className="text-xs text-muted-foreground">{t("poutchVersion", { v: cat.meta.version, date: new Intl.DateTimeFormat(lang, { day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(cat.meta.at)) })} <Link href="/notes-de-version?jeu=dofus" className="font-medium underline underline-offset-2">{t("poutchNews")}</Link></p>
            </>
          )}
        </Panel>
      )}
    </FullPage>
  );
}
