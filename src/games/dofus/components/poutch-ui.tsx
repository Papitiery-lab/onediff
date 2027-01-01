"use client";

/* The Poutch: the fight takes the whole page, everything else is laid over the arena. */
import { useEffect, useMemo, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { BrickWall, ChevronDown, Footprints, Info, ListFilter, Map as MapIcon, Move, RotateCcw, Save, ScrollText, Shirt, SlidersHorizontal, Swords, Undo2, Volume2, VolumeX, Zap, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { Link } from "@/i18n/navigation";
import { toast } from "@/components/common/toaster";
import { className as classLabel } from "../catalog-lite";
import { creatureArt } from "../ankama-art";
import { buildName } from "../gallery";
import { itemIcon, newBuild, type Build } from "../model";
import { wornOf } from "../poutch/duel-worn";
import { elementOf, pushHit, spellHit, trapHits, type Element, type Range3, type Target } from "../poutch/damage";
import { at, dist, FIELD, inZone, key, reach, same, TRAINING, walk, zoneKnown, type Cell, type Reach } from "../poutch/grid";
import { ARENAS } from "../poutch/arenas";
import { bonusOf, boosted, nextTurn, per, total, type Active } from "../poutch/bonus";
import { sheetOf, type Sheet } from "../poutch/sheet";
import { roundTotals, spellTotals } from "../poutch/rounds";
import { isMuted, playSound, setMuted, soundOf, type Sound } from "../poutch/sounds";
import { bonusesOf, solver, stack, type Best } from "../poutch/chain";
import { covers, play, seenBy, seenByPlayer, stepTo, type Laid, type Moved, type Places, type Sprung } from "../poutch/moves";
import { arrive, creatureOf, leave, nextRound, plan, slotsUsed, standing, worthOf, type Ally, type Creature, type Summoner } from "../poutch/summons";
import { choicesOf, inBar, pick as pickOf, swapped, takenBy } from "../poutch/variants";
import { costIn, heldIn, homeOnly, limitIn, maxRange, onGround, reachIn, refusalIn, roadsOf, aimIn, canAct, gripIn, lanceIn, turnsOf, unitOf, usable, type Ground, type Note } from "../poutch/duel";
import { homeHits } from "../poutch/duel-lance";
import { deedsOf, LANCE, onLanceOnly } from "../poutch/lance";
import { bestIn, castOn, DUMMY, duelOf, lifeAt, openingOf, playedOut, putOn, replayOn, roundOn, walkOn, type Played, type Rest, type After as Left, type Life, type Struck, type Training } from "../poutch/training";
import { SACRIER } from "../poutch/blood";
import { OSAMODAS } from "../poutch/osa";
import { PainState } from "./blood-ui";
import { LanceNotes, LanceState } from "./lance-ui";
import { SINGULAR } from "../poutch/feca";
import { rushed } from "../poutch/duel-marks";
import { creatureSpellsOf, duelFamiliesOf, forSelf, isUsable, limitOf, partly, spellsOf, weaponOf, type Cast, type Family, waitOf, type SimSpell, headsIn } from "../poutch/spells";
import { range as span, STATE_KINDS, type Hit, type TrapKind, type Zone } from "../spell-damage";
import { newId, readTrial, TRIAL } from "./my-data";
import { PASTED, pastedBuild } from "../pasted";
import { GearChoice } from "./gear-choice";
import { GearPicker, type Pasted } from "./gear-picker";
import { glowOf, heldIcon } from "../poutch/vials";
import { floatsOf } from "./floats";
import { groundMarks } from "./ground-marks";
import { DamageNotes, EffectDetail, glyphColor, NOTE_COLOR, TrapDetail, trapColor, trapEl, useNoteText } from "./spell-effects";
import { EffectList, EL_COLOR, EL_STAT, StatIcon, StatText } from "./stat-icon";
import { AnkamaCredit } from "./ankama-credit";
import { ArenaPicker } from "./arena-picker";
import { FullPage, FullScreenButton, GLASS, ICON_BUTTON, Panel, useHeight } from "./full-screen";
import { trapArtOf } from "./creature-art";
import { FILL, PoutchBoard, type Fx, type Tint } from "./poutch-board";
import type { AnyBuild, Fighter, Setup } from "../poutch/setup";
import { FightLobby, newSetup } from "./fight-lobby";
import { firstBuild, forgeHref, iconsOf, GIVEN, suits, useAllBuilds } from "./fight-builds";
import { LeaveFight, SpellPicker, useBuildEditor, WornItems } from "./fight-gear";
import { After, BONUS_ICON as ICON, FamilyTabs, MySpells, VariantButton, SpellList, SpellRules, tidy, useBonusText, WeaponButton } from "./spell-bar";
import { TurnStrip, type TurnFace } from "./turn-strip";
import { FighterSheet } from "./fighter-sheet";
import { ClassPicker, SegmentedButtons } from "./ui";
import { figureUrl, officialArt } from "../look";
import { SpellCard } from "./spell-card";
import { TipCard, useTip } from "./tip";
import { useCatalog } from "./use-catalog";

type Lang = "fr" | "en";
/** What the panel of the gear shows. */
type GearTab = "stuff" | "items" | "spells";
type Open = "fighter" | "gear" | "map" | "journal" | "setup" | "spell" | "best" | "compare";
type Tool = "play" | "dummy" | "wall";
/** Where each stood before the last move, and whether the dummy is carried. */
type Trail = Pick<Places, "meBefore" | "dummyBefore" | "carried">;
const NO_TRAIL: Trail = { meBefore: null, dummyBefore: null, carried: false };
/** A spell cast. `bonus` = the bonuses active at that moment, to play the same hit again with another build. */
type Shot = Cast & { kind: "cast"; n: number; /** It left a glyph on the ground. */ put?: "trap" | "glyph" | "other"; name: string; img: string; ap: number; range: Range3 | null; crit: Range3 | null; color: string | null; el: Element | null; /** Base damage the spell gained from who stood in its zone, and the share of its MP the caster had left. */ heads: number; share: number; melee: boolean; bonus: Active[]; gave: Active[]; from: Cell; aim: Cell; to: Cell; /** Pushback damage, and the cells the push had left. */ push: number; crash: number; moved: Moves; /** It laid a trap. */ laid?: true; /** Who cast it: 0 for the player, else a summon, as it was then. */ by: number; ally?: Pick<Ally, "creature" | "bonus">; /** What it put on the board. */ born?: { name: string; count: number }; /** Shields, heals, AP taken: what it did beside, in words. */ told?: string[]; /** The training as it was, to play the same cast with another build. */ was?: Training; /** The turn it counts from now, when it comes back sooner. */ since?: number };
/** What a cast moved: cells covered by each, or the two swapped, the dummy carried or thrown. */
type Moves = { swapped: boolean; dummy: number; me: number; held: "carried" | "thrown" | null };
/** A trap that went off. `before`: what the dummy was like then, to play the same hit again with another build. */
type Snap = { kind: "trap"; n: number; turn: number; name: string; img: string; sprung: Sprung; range: Range3 | null; push: number; el: Element | null; bonus: Active[]; before: { taken: number; left: number } };
/** Damage of a poison, a mark or an Éclipse. `cast`: it came with the cast just before. */
type Effect = { kind: "effect"; n: number; turn: number; name: string; img: string; range: Range3; push: 0; cast: boolean };
/** A summon that went away, or changed into another. */
type Gone = { kind: "gone"; n: number; turn: number; name: string; img: string; into: string | null };
/** One line of the fight journal: everything done, newest first. */
type Line = Shot | Snap | Gone | Effect | { kind: "told"; n: number; turn: number; name: string; img: string; text: string } | { kind: "walk"; n: number; turn: number; mp: number; by: number; name: string } | { kind: "dummy"; n: number; turn: number };
/** The fight as it stood before an action, to take it back. */
/** The bonuses and states, and what else the rules of the fight keep. Null before the first play: what the class starts with. */
type Kept = { active: Active[]; rest: Rest } | null;
type Fight = { /** Whose turn it was. */ who: number; me: Cell; dummy: Cell; trail: Trail; turn: number; spent: { ap: number; mp: number }; held: Kept; log: Line[]; traps: Laid[]; allies: Ally[]; grounds: Ground[]; later: Training["later"]; life: Wounded };
/** What a Sacrieur has left, and the life it had whole then: another item changes both. Null: nothing lost. */
type Wounded = (Life & { full: number }) | null;

const ELS: Element[] = ["neutral", "earth", "fire", "water", "air"];
const FIELD_CLS = "h-10 w-full rounded-lg border border-border bg-background px-2 text-sm text-foreground tabular-nums";
const START_ME = at(2, 10);
// Four cells away in a straight line, to the right: neither hides the other.
const START_DUMMY: Cell = { x: START_ME.x + 4, y: START_ME.y };


/** Several of the same that go away together make one line. */
const goneLines = (l: { name: string; img: string; into: string | null }[], from: number, turn: number): Gone[] => {
  const names = [...new Map(l.map((x) => [`${x.name}|${x.into}`, x])).values()];
  return names.map((x, i) => { const n = l.filter((o) => o.name === x.name && o.into === x.into).length; return { kind: "gone", n: from + names.length - i, turn, ...x, name: n > 1 ? `${x.name} × ${n}` : x.name }; });
};
/** What the player hands down to a summon, with the bonuses it has at that moment. */
const summonerOf = (s: Sheet, bonus: Active[]): Summoner => ({ atk: boosted(s.atk, bonus), life: s.life, mp: s.mp + total(bonus, "mp"), crit: s.crit + total(bonus, "crit"), range: s.range + total(bonus, "range") });
/** The Lapino spell that changes what it can cast. */
const MUTATION = 25787;
const ALLY_COLOR = "#a86fd0";

/** The Poutch: a training dummy on a fight board, hit with the spells of any class and the gear of a build. Damage is provisional until the formula is calibrated. */
export function PoutchUi({ start, onFight }: { /** Who comes back from a fight. */ start: Fighter | null; /** Starts a Kolizeum fight, with the gear of the pasted list when there is one. */ onFight: (s: Setup, pasted: Build | null) => void }) {
  const t = useTranslations("Dofus");
  const lang = useLocale() as Lang;
  const en = lang === "en" ? 1 : 0;
  const cat = useCatalog();
  const { buffText, whenText } = useBonusText();
  const noteText = useNoteText();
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
  /** Glyphs, and the circle of a Holmgang. */
  const [grounds, setGrounds] = useState<Ground[]>([]);
  /** The Éclipses that will come down. */
  const [later, setLater] = useState<Training["later"]>([]);
  const [life, setLife] = useState<Wounded>(null);
  const [allies, setAllies] = useState<Ally[]>([]);
  // Who plays: 0 for the player, else the number of a summon.
  const [acting, setWho] = useState(0);
  // A summon that falls in its own turn: what follows passes the turn on.
  const who = allies.some((a) => a.n === acting) ? acting : 0;
  const fallen = who !== acting;
  /** Whose sheet is open. */
  const [face, setFace] = useState(0);
  const [walls, setWalls] = useState<ReadonlySet<string>>(new Set());
  // The Kolizeum arena, or null for the training field.
  const [arenaId, setArenaId] = useState<number | null>(null);
  const [open, setOpen] = useState<Open | null>(null);
  const [muted, setMute] = useState(false);
  /** The choice of the training, over the fight. */
  const [lobby, setLobby] = useState<Setup | null>(null);
  /** With a finger: the cell chosen first, that a second tap confirms. */
  const [pinned, setPinned] = useState<Cell | null>(null);
  const tips = useTip();
  const [topRef, topH] = useHeight();
  const [dockRef, dockH] = useHeight();
  /** The spell filters, folded on a phone. */
  const [filters, setFilters] = useState(false);
  // The gear made from a pasted list, and what was read in it. Or the one sent from La Forge to be tried, without saving it.
  const [pasted, setPasted] = useState<{ build: Build; read: Pasted | null; /** Changed here: the draft of La Forge no longer says it all. */ changed?: boolean } | null>(null);
  const [gearTab, setGearTab] = useState<GearTab>("stuff");
  /** The search of an item is open over the panel. */
  const [picking, setPicking] = useState(false);
  const [sel, setSel] = useState<number | null>(null);
  const [turn, setTurn] = useState(1);
  const [spent, setSpent] = useState({ ap: 0, mp: 0 });
  const [kept, setKept] = useState<Kept>(null);
  const [log, setLog] = useState<Line[]>([]);
  const [hpMax, setHpMax] = useState(5000);
  const [res, setRes] = useState({ pct: per(() => 0), flat: per(() => 0), push: 0, crit: 0, melee: 0, ranged: 0 });
  const [fx, setFx] = useState<Fx | null>(null);
  const [aimed, setAimed] = useState<Cell | null>(null);
  // The best turn found, and the state of the fight it was found for.
  const [best, setBest] = useState<{ key: string; turn: Best } | "busy" | null>(null);
  const [canWalk, setCanWalk] = useState(true);
  /** What is left to play of that turn. */
  const [queue, setQueue] = useState<({ walk: Cell } | { cast: SimSpell; aim?: Cell })[]>([]);
  const [past, setPast] = useState<Fight[]>([]);
  const { builds, saved, updateSaved, ready } = useAllBuilds(pasted?.build ?? null);
  const edit = useBuildEditor({ cat, saved, updateSaved, onTrial: (b) => setPasted((old) => b && { build: b, read: old?.read ?? null, changed: true }) });
  // The address already read. The page stays alive when the player moves to another one: coming back with a new address must open the new build.
  const started = useRef<string | null>(null);

  // The build named in the address (from the character sheet), else the last saved one, else one of ours.
  useEffect(() => {
    if (started.current === window.location.search || !ready || !cat) return;
    const asked = new URLSearchParams(window.location.search).get("b");
    // Saved on another device: the account's list comes a moment after the browser's, this runs again when it does.
    const tried = asked === TRIAL ? readTrial() : null;
    started.current = !asked || asked === TRIAL || builds.has(asked) ? window.location.search : null;
    if (start) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setCls(start.cls);
      return setBuildId(start.buildId);
    }
    if (tried) setPasted({ build: { ...tried, id: PASTED }, read: null });
    const first = (tried && { ...tried, id: PASTED }) || (asked && builds.get(asked)) || saved[0] || GIVEN[0];
    setBuildId(first.id);
    if (first.cls) setCls(first.cls);
    // Sent here from a build: ready to hit, with its weapon if it reaches the dummy, else with the first spell that does.
    if (tried || (asked && first.id === asked)) {
      const own = takenBy(spellsOf(cat.classBySlug.get(first.cls || "sacrieur")?.i ?? 0), first, first.cls || "sacrieur", sheetOf(first, cat)).filter((s) => !s.common);
      const arm = first.slots.weapon != null ? weaponOf(cat.itemById.get(first.slots.weapon), first.forged) : null;
      const go = [...(arm ? [arm] : []), ...own].find((s) => s.hits.length > 0 && s.firstTurn === 0 && reach(s.range, START_ME, START_DUMMY, new Set()) === "ok");
      if (go) setSel(go.id);
    }
  }, [ready, cat, builds, saved, start]);

  const arena = ARENAS.find((a) => a.id === arenaId) ?? null;
  const field = arena?.field ?? TRAINING;
  const build = builds.get(buildId) ?? null;
  const sheet = useMemo(() => (cat ? sheetOf(build, cat) : null), [build, cat]);
  const other = builds.get(rival) ?? null;
  const otherSheet = useMemo(() => (cat && other ? sheetOf(other, cat) : null), [other, cat]);
  const info = cat?.classBySlug.get(cls);
  const spells = useMemo(() => (info && sheet ? takenBy(spellsOf(info.i), build, cls, sheet) : []), [info, build, cls, sheet]);
  const weaponIn = (b: AnyBuild | null) => (cat && b?.slots.weapon != null ? weaponOf(cat.itemById.get(b.slots.weapon), b.forged) : null);
  const weapon = weaponIn(build);
  const otherWeapon = weaponIn(other);
  const spellById = useMemo(() => new Map(spells.map((s) => [s.id, s])), [spells]);
  const byId = { get: (id: number) => (id < 0 ? (weapon?.id === id ? weapon : undefined) : (spellById.get(id) ?? creatureSpellsOf([id])[0])) };
  /** What gave a bonus: a spell, or an item one wears. */
  const giverOf = (id: number) => { const it = id < 0 ? cat?.itemById.get(-id) : undefined; return it ? { name: [it.n, it.e], img: itemIcon(it.ic) } : byId.get(id); };
  const wearsNow = useMemo(() => wornOf(build?.slots), [build]);
  // What the class starts with holds until something is played.
  const opening = kept || !sheet ? null : openingOf({ cls, sheet, worn: wearsNow, spells, field: arena?.field ?? TRAINING, walls, me, dummy, trail: NO_TRAIL, turn: 1, spent: { ap: 0, mp: 0 }, active: [], traps: [], allies: [], casts: [], res, grounds: [], later: [] });
  const { active, rest } = kept ?? opening ?? { active: [], rest: { last: 0, on: [] } };
  const setActive = (list: Active[]) => setKept({ active: list, rest });
  const icons = useMemo(() => (cat ? iconsOf(build, cat) : {}), [cat, build]);
  const tgt: Target = { resistPct: res.pct, resistFlat: res.flat, resistPush: res.push, held: { crit: res.crit, melee: res.melee, ranged: res.ranged }, taken: total(active.filter((a) => a.who === DUMMY || a.value > 0), "taken") };

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setMute(isMuted()), []);

  if (!cat || !sheet) return <FullPage label={t("poutchTitle")}><p className="grid h-full animate-pulse place-items-center text-muted-foreground">{t("loading")}</p></FullPage>;

  const gained = (k: "ap" | "mp") => total(bonusOf(active, 0), k);
  /** What a fighter of the player's side has now: its characteristics with its bonuses, and what is left of its AP and MP. */
  const stateOf = (a: Ally | null) => {
    const own = a ? worthOf(a.creature, summonerOf(sheet, a.bonus)) : sheet;
    const bonus = bonusOf(active, a?.n ?? 0);
    const used = a?.spent ?? spent;
    return { own, bonus, atk: boosted(own.atk, bonus), ap: own.ap + total(bonus, "ap") - used.ap, mp: own.mp + total(bonus, "mp") - used.mp, po: own.range + total(bonus, "range"), crit: own.crit + total(bonus, "crit"),
      share: used.mp > 0 ? Math.max(0, 1 - used.mp / Math.max(1, own.mp + total(bonus, "mp"))) : 1 };
  };
  const ally = allies.find((a) => a.n === who) ?? null;
  const { bonus, atk, ap, mp, po, share, crit: critNow } = stateOf(ally);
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
  /** The other spell of its pair, learned already: one touch takes it instead. */
  const choices = choicesOf(info ? spellsOf(info.i) : []);
  const twin = spell && !spellById.has(spell.id) ? undefined : choices.find((c) => c.length === 2 && c.some((s) => s.id === spell?.id))?.find((s) => s.id !== spell!.id && s.level <= (sheet.atk.level ?? 200));
  // The rules of the fight, for all that is more than damage and movements: the Lance, shields, heals, poisons, glyphs, states.
  const training: Training = { cls, sheet, worn: wearsNow, spells: weapon ? [...spells, weapon] : spells, field, walls, me, dummy, trail, turn, spent, active, traps, allies, rest, acting, casts: log.flatMap((l) => (l.kind === "cast" ? [{ spell: l.spell, turn: l.since ?? l.turn, onTarget: l.onTarget, n: l.n, by: l.by }] : [])), res, grounds, later, ...(cls === SACRIER && life ? { life: { hp: Math.max(1, Math.round((life.hp * sheet.life) / life.full)), max: Math.round((life.max * sheet.life) / life.full) } } : {}) };
  const duel = duelOf(training);
  const unit = unitOf(duel, who)!;
  // The pain of a Sacrieur changes all it does.
  const blood = cls === SACRIER;
  const worn = blood ? unit.atk : atk;
  // The creatures of an Osamodas follow, share and give themselves up: only the rules of the fight know it.
  const osa = cls === OSAMODAS;
  const busy = blood || osa || wearsNow.length > 0 || active.some((a) => a.who === DUMMY) || grounds.length > 0 || later.length > 0;
  const deep = (s: SimSpell) => !!s.script || (!s.trap && !trail.carried && usable(s) && (busy || !!s.lance || SINGULAR.has(s.id) || s.extras.length > 0 || s.glyphs.length > 0 || !isUsable(s)));
  const can = (s: SimSpell) => isUsable(s) || deep(s);
  const selfOnly = (s: SimSpell) => (deep(s) ? homeOnly(heldIn(duel, unit, s)) : forSelf(s));
  const maxOf = (s: SimSpell) => (deep(s) ? maxRange(duel, unit, s) : Math.max(s.range.min, s.range.max + (s.rangeBoost ? po : 0) + total(bonus, "reach", s.id)));
  const casts = log.filter((l): l is Shot => l.kind === "cast").map((c) => (c.since === undefined ? c : { ...c, turn: c.since }));
  /** Everything that can hurt the dummy: spells, and traps that went off. */
  const strikes = log.filter((l): l is Shot | Snap | Effect => l.kind === "cast" || l.kind === "trap" || l.kind === "effect");
  const hits = strikes.filter((l) => l.range || l.push);
  const taken = hits.reduce((n, l) => [n[0] + l.push + (l.range?.min ?? 0), n[1] + l.push + (l.range?.max ?? 0)], [0, 0]);
  const left = [Math.max(0, hpMax - taken[1]), Math.max(0, hpMax - taken[0])];
  const add = (ls: { range: Range3 | null; push: number }[]) => ls.reduce((n, l) => ({ min: n.min + l.push + (l.range?.min ?? 0), max: n.max + l.push + (l.range?.max ?? 0), avg: n.avg + l.push + (l.range?.avg ?? 0) }), { min: 0, max: 0, avg: 0 });
  const fmt = (r: { min: number; max: number }) => (r.min === r.max ? `${r.min}` : `${r.min} ${t("poutchTo")} ${r.max}`);
  /** Its cost now: some summons cost more when the same one is already there. */
  const costOf = (s: SimSpell) => costIn(duel, unit, s);
  const ownCasts = casts.filter((c) => c.by === who);
  const limit = (s: SimSpell, onTarget = true) => deep(s) ? limitIn(duel, unit, s, onTarget ? DUMMY : null) : limitOf({ ...s, ap: costOf(s) }, { ap, turn, casts: ownCasts, onTarget });
  const holdOf = (s: SimSpell) => ({ why: can(s) ? limit(s, unitOf(duel, DUMMY)?.on == null) : "nosim", left: can(s) ? waitOf(s, turn, ownCasts) : 0, short: Math.max(0, costOf(s) - ap) });
  const told = tips.tip ? byId.get(tips.tip.id) : undefined;
  const others = [...everyone.filter((b) => b.n !== who).map((b) => key(b.at)), key(dummy)];
  // Everybody hides what stands behind.
  const screens = new Set([...walls, ...others]);
  const canReach = (s: SimSpell, c: Cell): Reach => (deep(s) ? (walls.has(key(c)) ? "sight" : reachIn(duel, unit, s, c)) : same(c, self) && s.range.min === 0 ? "ok" : walls.has(key(c)) ? "sight" : reach({ ...s.range, max: maxOf(s) }, self, c, screens));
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
  // Classes played line by line walk with the rules of the fight: portals, auras, walls between bombs.
  const ruled = wearsNow.length > 0 || spells.some((s) => s.script && !s.common);
  const roads = ruled ? roadsOf(duel, who) : null;
  const steps = (c: Cell) => roads ? (same(c, self) ? 0 : (roads.get(key(c))?.n ?? null)) : walk(self, c, isTrapped(c) && !blocked.has(key(c)) ? new Set([...onFoot].filter((k) => k !== key(c))) : onFoot, mp, field);
  const within = (z: Zone | undefined, aim: Cell, c: Cell) => !z || inZone(z.shape, z.p1, z.p2, self, aim, c);
  /** A spell cast on oneself goes off wherever the board is touched, unless a friend it can reach is touched. */
  const aimOf = (s: SimSpell, c: Cell) => (deep(s) ? aimIn(duel, unit, s, c) : !selfOnly(s) || (s.range.max > 0 && !same(c, self) && bodyAt(c) && canReach(s, c) === "ok") ? c : self);
  /** Why a cast on this cell is refused, or null. */
  const refusal = (s: SimSpell, c: Cell) => {
    if (deep(s)) return refusalIn(duel, who, s, c);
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
  const lance = who ? null : (lanceIn(duel, 0)?.at ?? null);
  const swept = (s: SimSpell, aim: Cell, c: Cell) => s.lance?.eclipse ? dist(aim, c) <= 2 : s.lance?.line ? homeHits(s, s.hits, self, aim, lance, c).length > 0 : s.glyphs.some((g) => onGround({ at: aim, zone: g.zone }, c)) || s.hits.some((h) => inHit(h, aim, c));

  const remember = () => setPast([{ who: acting, me, dummy, trail, turn, spent, held: kept, log, traps, allies, grounds, later, life }, ...past].slice(0, 30));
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
    setMe(last.me); setDummy(last.dummy); setTrail(last.trail); setTurn(last.turn); setSpent(last.spent); setKept(last.held); setLog(last.log); setTraps(last.traps); setAllies(last.allies); setGrounds(last.grounds); setLater(last.later); setLife(last.life);
    act(last.who);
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
      return [{ kind: "trap", n: l.length + 1, turn, name: of?.name[en] ?? "", img: of?.img ?? "", sprung, ...deals, el: trapEl(sprung.trap.kind, myAtk), bonus: active }, ...l];
    }, lines);
    const still = (n: number) => n <= 0 || after.some((a) => a.n === n);
    // Those who left without anybody taking their number.
    const leaving = allies.filter((a) => !after.some((b) => b.n === a.n || b.under?.n === a.n));
    setLog([...goneLines(leaving.map((a) => ({ name: nameOfAlly(a), img: imgOf(a), into: a.under ? a.under.creature.name[en] : null })), list.length, turn), ...list]);
    setAllies(after);
    if (!still(who)) pick(null);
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
    const heads = headsIn(s, self, aim, [dummy], [self, ...everyone.map((x) => x.at)]);
    const by = { melee, weapon: !!s.weapon, away: dist(aim, dummy), base: total(bonus, "base", s.id) + heads, mp: share };
    const hits = s.hits.filter((h) => inHit(h, aim, dummy));
    const range = spellHit(hits, s.status === "random", atk, tgt, by);
    const crit = spellHit(s.crit.filter((h) => inHit(h, aim, dummy)), s.status === "random", atk, tgt, { ...by, crit: true });
    const push = pushHit(end.crash, atk, tgt);
    const born = births(s, aim, { me: end.me, dummy: end.dummy, list: shifted(allies, end) });
    return { end, self: after.me, born: born && typeof born !== "string" ? born : null, push, chain: chainOf(end, (range?.avg ?? 0) + push), melee, range, crit, heads, share, el: hits[0] ? elementOf(hits[0].el, atk.chars) : null };
  };

  const flat = (n: number): Range3 => ({ min: n, max: n, avg: n });
  const effects = (list: Struck[], from: number, at: number, cast: boolean): Effect[] => list.map((x, i): Effect => ({ kind: "effect", n: from + i + 1, turn: at, name: nameOf(x.spell), img: giverOf(x.spell)?.img ?? "", range: flat(x.n), push: 0, cast })).reverse();
  /** What happened beside the damage on the dummy, in words. */
  const toldOf = (notes: Note[], left: Left, /** Who has just come: the line names it already. */ born: number[] = []) => [...new Set(notes.filter((n) => !(n.id === DUMMY && n.kind === "hurt") && (n.state !== "mark" || left.active.some((a) => a.who === n.id && a.mark === n.mark))).map((n) => {
    const a = [...left.allies, ...allies].find((x) => x.n === n.id);
    const text = noteText(n);
    return n.state === "lanceBack" || n.state === "lanceLaid" || born.includes(n.id) ? text : `${n.id === DUMMY ? t("poutchOnDummy") : a ? nameOfAlly(a) : t("poutchYou")}${t("koliColon")}${text}`;
  }))];
  /** One line of the journal for each spell or item that did something, newest first. */
  const toldLines = (notes: Note[], left: Left, from: number, at: number): Line[] => {
    const givers = [...new Set(notes.map((n) => n.spell))];
    return givers.flatMap((id) => { const said = toldOf(notes.filter((n) => n.spell === id), left); return said.length ? [{ id, text: said.join(", ") }] : []; })
      .map(({ id, text }, i): Line => ({ kind: "told", n: from + i + 1, turn: at, name: nameOf(id), img: giverOf(id)?.img ?? "", text })).reverse();
  };
  /** Puts everybody where the rules of the fight leave them. The Lance that comes back is no loss: it is told apart. */
  const become = (left: Left, lines: Line[]) => {
    const lost = allies.flatMap((a) => {
      const b = left.allies.find((x) => x.n === a.n);
      if (a.creature.id === LANCE || (b && b.creature.id === a.creature.id) || (!b && left.allies.some((x) => x.under?.n === a.n))) return [];
      return [{ name: nameOfAlly(a), img: imgOf(a), into: (b?.creature ?? a.under?.creature)?.name[en] ?? null }];
    });
    setLog([...goneLines(lost, lines.length, left.turn), ...lines]);
    setMe(left.me); setDummy(left.dummy); setTrail(left.trail); setTurn(left.turn); setSpent(left.spent); setKept({ active: left.active, rest: left.rest ?? rest }); setTraps(left.traps); setAllies(left.allies); setGrounds(left.grounds); setLater(left.later); if (left.life) setLife({ ...left.life, full: sheet.life });
    if (who && !left.allies.some((a) => a.n === who)) pick(null);
  };
  /** The casts whose spell comes back sooner. */
  const aged = (lines: Line[], sooner: { n: number; turn: number }[]) => lines.map((l) => { const x = l.kind === "cast" && sooner.find((o) => o.n === l.n); return x ? { ...l, since: x.turn } : l; });
  const castDeep = (s: SimSpell, aim: Cell) => {
    const o = castOn(training, who, s, aim);
    remember();
    const { after, event, range, crit, push, crash, melee, struck, gave, sooner } = o;
    const swapped = !same(self, dummy) && same(o.self, dummy) && same(after.dummy, self);
    const moved: Moves = { swapped, dummy: swapped ? 0 : dist(dummy, after.dummy), me: swapped ? 0 : dist(self, o.self), held: null };
    const newcomer = after.allies.find((a) => event.born.includes(a.n) && a.creature.id !== LANCE);
    const told = toldOf(event.notes, after, event.born);
    const n = log.length + 1;
    const line: Shot = { kind: "cast", n, name: s.name[en], img: s.img, spell: s.id, turn, onTarget: same(aim, dummy), ap: costOf(s), melee, range, crit, color: event.el && EL_COLOR[event.el], el: event.el, heads: 0, share, bonus: active, gave, push, crash, moved, from: self, aim, to: dummy, by: who, ...(ally ? { ally: { creature: ally.creature, bonus: ally.bonus } } : {}), ...(newcomer ? { born: { name: nameOfAlly(newcomer), count: event.born.length } } : {}), told, was: training, ...(event.laid ? { put: after.traps.length > traps.length ? "trap" as const : after.grounds.length > grounds.length ? "glyph" as const : "other" as const } : {}) };
    become(after, [...effects(struck, n, turn, true), line, ...aged(log, sooner)]);
    const all = add([{ range, push }, ...struck.map((x) => ({ range: flat(x.n), push: 0 }))]);
    const hurt = all.max > 0;
    const others = event.notes.filter((x) => x.kind !== "hurt" && !event.born.includes(x.id) && (x.state !== "mark" || after.active.some((a) => a.who === x.id && a.mark === x.mark)));
    const main = others[0];
    const landed = (id: number) => (id === DUMMY ? after.dummy : id === 0 ? after.me : after.allies.find((a) => a.n === id)?.at);
    show({
      from: self, to: hurt ? dummy : newcomer ? newcomer.at : moved.me ? o.self : aim, color: line.color ?? (hurt ? "#a7a196" : main ? NOTE_COLOR[main.kind] : newcomer ? ALLY_COLOR : gave.length ? "#16a34a" : "#6b7280"), hit: hurt, melee, el: event.el, kind: hurt ? "hit" : newcomer ? "summon" : gave.length || main ? "bonus" : "hit",
      text: hurt ? `≈ −${all.avg}` : newcomer ? nameOfAlly(newcomer) : main ? null : gave.length ? buffText(gave[0]) : event.moved || event.laid || later.length < after.later.length ? null : t("poutchNoTarget"), ...(hurt && all.min !== all.max ? { sub: fmt(all) } : {}),
      more: floatsOf(others, main || hurt ? event.gave : [], { note: noteText, buff: buffText, where: landed }, hurt ? dummy : newcomer?.at ?? null),
    });
  };

  const cast = (s: SimSpell, aim: Cell) => {
    const onTarget = same(aim, dummy);
    const why = refusal(s, aim);
    if (why) return show({ from: self, to: aim, color: "#b45309", text: t(`poutchWhy_${why}`), hit: false, melee: false, el: null, kind: "hit", refused: true });
    if (deep(s)) return castDeep(s, aim);
    remember();
    const cost = costOf(s);
    const by = { by: who, ...(ally ? { ally: { creature: ally.creature, bonus: ally.bonus } } : {}) };
    if (s.trap) {
      setTraps([...traps, { n: Math.max(0, ...traps.map((l) => l.n)) + 1, spell: s.id, at: aim, kind: s.trap }]);
      setSpent({ ...spent, ap: spent.ap + cost });
      setLog([{ kind: "cast", n: log.length + 1, name: s.name[en], img: s.img, spell: s.id, turn, onTarget, ap: cost, melee: false, range: null, crit: null, color: null, el: null, heads: 0, share: 1, bonus: active, gave: [], push: 0, crash: 0, moved: { swapped: false, dummy: 0, me: 0, held: null }, from: me, aim, to: dummy, laid: true, ...by }, ...log]);
      return show({ from: me, to: aim, color: trapColor(s.trap, myAtk), text: null, hit: false, melee: false, el: null, kind: "trap" });
    }
    const { end, self: landed, born, push, chain, melee, range, crit, heads, share, el } = strike(s, aim);
    const color = el && EL_COLOR[el];
    const threw = trail.carried && !end.carried;
    // A longer range that comes with carrying goes once the target is thrown.
    const gave = threw ? [] : bonusesOf(s, who, everyone, dummy, (b, c) => within(b.zone, aim, c));
    const swapped = !same(self, dummy) && same(landed, dummy) && same(end.dummy, self);
    const moved: Moves = { swapped, dummy: swapped || threw || end.carried ? 0 : dist(dummy, end.dummy), me: swapped ? 0 : dist(self, landed), held: threw ? "thrown" : end.carried && !trail.carried ? "carried" : null };
    const line: Shot = { kind: "cast", n: log.length + 1, name: s.name[en], img: s.img, spell: s.id, turn, onTarget, ap: cost, melee, range, crit, color, el, heads, share, bonus: active, gave, push, crash: end.crash, moved, from: self, aim, to: dummy, ...by, ...(born ? { born: { name: nameOfAlly({ creature: born.creature, spell: s.id }), count: born.put.length } } : {}) };
    if (!ally) setSpent({ ...spent, ap: spent.ap + cost });
    let list = shifted(allies, end).map((a) => (a.n === who ? { ...a, spent: { ...a.spent, ap: a.spent.ap + cost }, ...(s.id === MUTATION ? { changed: true as const } : {}) } : a));
    if (born) list = arrive(list, born, { spell: s.id, turn, bonus: bonusOf(active, 0), summoning: s.summon! });
    if (s.dies) list = leave(list, [who]);
    const next = stack(active.filter((a) => !(a.once && range) && !(threw && a.stat === "reach" && a.of === a.spell)), gave, s);
    settle(end, chain, [line, ...log], next, list);
    const displaced = swapped || moved.dummy > 0 || moved.me > 0 || moved.held !== null;
    const more = add(chain);
    if (!range && !push && more.max > 0) return showChain(end, chain);
    show({
      from: self, to: range || push ? dummy : displaced && !born ? landed : aim, color: color ?? (range || push ? "#a7a196" : born ? ALLY_COLOR : gave.length ? "#16a34a" : "#6b7280"), hit: !!range || push > 0, melee, el, kind: range || push ? "hit" : born ? "summon" : gave.length ? "bonus" : "hit",
      text: range ? `≈ −${range.avg + push + more.avg}` : push ? `≈ −${push + more.avg}` : born ? nameOfAlly({ creature: born.creature, spell: s.id }) : displaced ? null : gave.length ? buffText(gave[0]) : t("poutchNoTarget"),
      ...(range && range.min !== range.max ? { sub: fmt({ min: range.min + push + more.min, max: range.max + push + more.max }) } : {}),
    });
  };

  /** Puts everybody where a walk leaves them, and tells what it set off. */
  const settled = (after: Left, struck: Struck[], notes: Note[], lines: Line[]) => {
    const all: Line[] = [...effects(struck, lines.length, turn, false), ...lines];
    become(after, [...toldLines(notes, after, all.length, turn), ...all]);
    const sum = add(struck.map((x) => ({ range: flat(x.n), push: 0 })));
    if (sum.max) show({ from: after.dummy, to: after.dummy, color: "#dc2626", hit: true, melee: true, el: null, kind: "hit", text: `≈ −${sum.avg}` });
  };
  /** The fighter who plays walks to a cell. */
  const goTo = (c: Cell) => {
    const n = steps(c);
    if (!n) return;
    remember();
    // Steps in a row make one line.
    const last = log[0];
    const walked = (mp: number): Line[] => (last?.kind === "walk" && last.turn === turn && last.by === who ? [{ ...last, mp: last.mp + mp }, ...log.slice(1)] : [{ kind: "walk", n: log.length + 1, turn, mp, by: who, name: ally ? nameOfAlly(ally) : "" }, ...log]);
    const led = ruled || (osa && active.some((a) => a.stat === "leash")) ? walkOn(training, who, c) : null;
    if (led) { settled(led.after, led.struck, led.notes, walked(led.mp)); return sound("step"); }
    const end = stepTo(who || "me", c, places);
    const chain = chainOf(end);
    settle(end, chain, walked(n), rushed(active, who, n), shifted(allies, end).map((a) => (a.n === who ? { ...a, spent: { ...a.spent, mp: a.spent.mp + n } } : a)));
    sound("step");
    showChain(end, chain);
    if (!ally) setSpent({ ...spent, mp: spent.mp + n });
  };
  const tap = (c: Cell, touch: boolean) => {
    setQueue([]);
    if (fallen) return;
    if (tool === "wall") {
      if (bodyAt(c) || same(c, dummy)) return;
      const next = new Set(walls);
      if (!next.delete(key(c))) next.add(key(c));
      setWalls(next);
    } else if (tool === "dummy") {
      if (bodyAt(c) || same(c, dummy) || walls.has(key(c))) return;
      remember();
      if (ruled) { const put = putOn(training, DUMMY, c); return settled(put.after, put.struck, put.notes, [{ kind: "dummy", n: log.length + 1, turn }, ...log]); }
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
    } else if (bodyAt(c) && !allies.some((a) => a.creature.id === LANCE && same(a.at, c))) {
      // Each plays in its turn: nothing to choose here.
      return;
    } else {
      goTo(c);
    }
  };
  /** From a Lance on the ground, a spell shows what it does there. */
  const lanceAim = (s: SimSpell) => (s.lance && lance && refusal(s, lance) === null ? lance : null);
  // The zone shown: around the place under the finger, or the one it chose, else the dummy when it is in reach, the caster for a spell cast on oneself.
  const looked = aimed ?? (spell ? pinned : null);
  const pointed = tool === "play" && looked && (!spell || ((!selfOnly(spell) || !same(aimOf(spell, looked), self)) && refusal(spell, looked) === null)) ? looked : null;
  const aim = spell ? (selfOnly(spell) ? (pointed ?? self) : (pointed ?? (refusal(spell, dummy) === null ? dummy : lanceAim(spell)))) : null;
  // What was on the screen before the finger touched it again.
  const shownAim = spell && (selfOnly(spell) ? self : pinned && refusal(spell, pinned) === null ? pinned : refusal(spell, dummy) === null ? dummy : lanceAim(spell));
  type Expected = { end: Moved; born: { put: Cell[] } | null; range: Range3 | null; push: number; chain: { range: Range3 | null; push: number }[] };
  const foreseen = (s: SimSpell, c: Cell): Expected | null => {
    if (!deep(s)) return strike(s, c);
    if (refusal(s, c) !== null) return null;
    const o = castOn(training, who, s, c);
    return { ...o, born: null, chain: o.struck.map((x) => ({ range: flat(x.n), push: 0 })) };
  };
  const expected = spell && aim && tool === "play" ? foreseen(spell, aim) : null;
  const tint = (c: Cell): Tint | null => {
    if (walls.has(key(c)) || tool !== "play") return null;
    if (spell) {
      if (aim && (spell.trap ? hurts(spell.trap, aim, c) : swept(spell, aim, c))) return "zone";
      if (selfOnly(spell)) return same(aimOf(spell, c), c) && canReach(spell, c) === "ok" ? "range" : null;
      const r = canReach(spell, c);
      return r === "ok" ? "range" : r === "sight" ? "blocked" : null;
    }
    return !same(c, self) && !bodyAt(c) && steps(c) !== null ? "walk" : null;
  };
  // The best turn holds as long as nothing it depends on has changed.
  const fightKey = [log.length, turn, buildId, cls, hpMax, canWalk, JSON.stringify([me, dummy, [...walls], res, active, spent, allies.map((a) => a.at), life])].join("|");
  const findBest = () => {
    setBest("busy");
    // Leaves the time to draw "working on it" first.
    setTimeout(() => {
      // The Lance and the life of a Sacrieur make the order of the spells matter: the rules of the fight look for it.
      if ((blood || (osa && allies.length > 0) || spells.some((x) => x.lance || x.script)) && !trail.carried) return setBest({ key: fightKey, turn: bestIn(training, canWalk, 1500) });
      const own = [...spells, ...(weapon ? [weapon] : [])];
      const state = { places, active, spent: spent.ap, turn, casts: casts.filter((c) => c.by === 0), share: stateOf(null).share };
      const s = solver(own, { atk: sheet.atk, ap: sheet.ap, range: sheet.range, crit: sheet.crit }, { ...tgt, taken: 0 }, sheet.atk.level ?? 200);
      const plain = canWalk && !trail.carried ? s.walking(state, Math.max(0, stateOf(null).mp)) : s.here(state);
      if (!wearsNow.length || trail.carried) return setBest({ key: fightKey, turn: plain });
      // The items one wears count too: the turn found without them is played with them, and another order may do better.
      const [with1, with2] = [playedOut(training, plain), bestIn(training, canWalk, 1200)];
      setBest({ key: fightKey, turn: with2.damage > with1.damage ? with2 : with1 });
    }, 30);
  };
  const found = best !== null && best !== "busy" && best.key === fightKey ? best.turn : null;
  const playBest = (b: Best) => {
    act(0);
    setTool("play");
    setOpen(null);
    setQueue([...(b.mp ? [{ walk: b.from }] : []), ...b.steps.map((x) => ({ cast: x.spell, aim: "aim" in x ? (x.aim as Cell) : undefined }))]);
  };
  const playNext = () => {
    const [step, ...rest] = queue;
    setQueue(rest);
    if (!step || who) return;
    if ("walk" in step) return goTo(step.walk);
    pick(step.cast.id);
    cast(step.cast, step.aim ?? (selfOnly(step.cast) ? me : dummy));
  };
  const endTurn = () => {
    setQueue([]);
    setPinned(null);
    sound("turn");
    if (!fallen) remember();
    if (!trail.carried) {
      const { after, struck, notes, sooner, acting: comes = 0 } = roundOn(training);
      const at = comes ? turn : turn + 1;
      const before = effects(struck.filter((x) => !x.next), log.length, turn, false);
      const then = effects(struck.filter((x) => x.next), log.length + before.length, at, false);
      const lines = [...then, ...before, ...aged(log, sooner)];
      become(after, [...toldLines(notes, after, lines.length, at), ...lines]);
      const all = add(struck.map((x) => ({ range: flat(x.n), push: 0 })));
      if (all.max) show({ from: dummy, to: dummy, color: "#dc2626", hit: true, melee: true, el: null, kind: "hit", text: `≈ −${all.avg}` });
      act(comes);
      return;
    }
    const follows = turnsOf(duel, 0).find((u) => u.id < acting && canAct(u));
    if (follows) return act(follows.id);
    setTurn(turn + 1);
    setSpent({ ap: 0, mp: 0 });
    const going = nextTurn(active);
    const { allies: list, gone } = nextRound(allies, turn + 1);
    setLog([...goneLines(gone.map(({ ally: a, into }) => ({ name: nameOfAlly(a), img: imgOf(a), into: into?.name[en] ?? null })), log.length, turn + 1), ...log]);
    setAllies(list);
    setActive(going.filter((a) => a.who === 0 || list.some((x) => x.n === a.who)));
    act(0);
  };
  const dismiss = (a: Ally) => {
    remember();
    settle({ ...stepTo("me", me, places) }, [], log, active, leave(allies, [a.n]));
  };
  const restart = (on = arena) => {
    setQueue([]);
    setTurn(1);
    setSpent({ ap: 0, mp: 0 });
    setKept(null);
    setLog([]);
    setFx(null);
    setPast([]);
    setMe(on?.me ?? START_ME);
    setDummy(on?.dummy ?? START_DUMMY);
    setTrail(NO_TRAIL);
    setTraps([]);
    setAllies([]);
    setGrounds([]);
    setLater([]);
    setLife(null);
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
  const chooseBuild = (id: string) => {
    setBuildId(id);
    const b = builds.get(id);
    if (b?.cls && b.cls !== cls) {
      setCls(b.cls);
      setTraps([]);
      setAllies([]);
      setGrounds([]);
      setLater([]);
      setLife(null);
      setKept(null);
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
  /** With items that work during a fight, the whole fight is played again: what one turn gave counts in the next. */
  const again = (s: Sheet): ReadonlyMap<number, ReturnType<typeof castOn>> => {
    const theirs = wornOf(other?.slots);
    if (!wearsNow.length && !theirs.length) return new Map();
    const plays = [...log].reverse().flatMap((l): (Played & { n: number })[] => {
      if (l.kind === "walk") return l.by === 0 ? [{ n: l.n, turn: l.turn, mp: l.mp }] : [];
      const sp = l.kind !== "cast" || !l.was ? null : l.spell < 0 ? theirWeapon(l) : byId.get(l.spell);
      return sp && l.kind === "cast" ? [{ n: l.n, turn: l.turn, was: l.was!, by: l.by, spell: sp, aim: l.aim }] : [];
    });
    return new Map(replayOn(plays, s, theirs).flatMap((o, i) => (o ? [[plays[i].n, o] as const] : [])));
  };
  const replay = (s: Sheet, played = again(s)) => add(round.map((l): { range: Range3 | null; push: number } => {
    // What came with a cast is played again with it.
    if (l.kind === "effect") return l.cast ? { range: null, push: 0 } : l;
    if (l.kind === "cast" && l.was) {
      const sp = l.spell < 0 ? theirWeapon(l) : byId.get(l.spell);
      if (!sp) return { range: null, push: 0 };
      const o = played.get(l.n) ?? castOn({ ...l.was, sheet: s }, l.by, sp, l.aim);
      return { range: add([{ range: o.range, push: 0 }, ...o.struck.map((x) => ({ range: flat(x.n), push: 0 }))]), push: o.push };
    }
    if (l.kind === "trap") return trapHits([l.sprung], boosted(s.atk, bonusOf(l.bonus, 0)), { ...tgt, taken: l.before.taken }, { left: l.before.left, full: hpMax })[0];
    const sp = l.spell < 0 ? theirWeapon(l) : byId.get(l.spell);
    const lands = sp?.hits.filter((h) => inZone(h.shape, h.p1, h.p2, l.from, l.aim, l.to));
    const bonuses = bonusOf(l.bonus, l.by);
    const them = boosted(l.ally ? worthOf(l.ally.creature, summonerOf(s, l.ally.bonus)).atk : s.atk, bonuses);
    const on = { ...tgt, taken: total(l.bonus, "taken") };
    return { push: pushHit(l.crash, them, on), range: sp && lands ? spellHit(lands, sp.status === "random", them, on, { melee: l.melee, weapon: !!sp.weapon, away: dist(l.aim, l.to), base: total(bonuses, "base", sp.id) + l.heads, mp: l.share }) : null };
  }));
  const mine = add(round);
  const theirs = otherSheet ? replay(otherSheet) : null;
  const theirAp = thisTurn.reduce((n, l) => n + (l.spell < 0 ? (theirWeapon(l)?.ap ?? 0) : l.ap), 0);
  const struck = round.some((l) => l.kind === "cast" && l.spell < 0);
  const nameOf = (id: number) => giverOf(id)?.name[en] ?? "";
  const shown = ally ? creatureSpellsOf(ally.creature.spells).filter((s) => family === "all" || duelFamiliesOf(s).includes(family)) : spells.filter((s) => s.common === (tab === "common") && (family === "all" ? showAll || can(s) : duelFamiliesOf(s).includes(family))).sort(inBar(build?.cls === cls ? build.deck : undefined));
  const hidden = spells.filter((s) => s.common === (tab === "common") && !can(s)).length;
  const lays = !ally && spells.some((s) => s.trap || s.glyphs.length);
  const guards = (ally ? shown : spells).some((s) => duelFamiliesOf(s).includes("guard"));
  const families = (["all", "hit", "bonus", ...(guards ? ["guard" as const] : []), "move", ...(lays ? ["trap" as const] : []), ...(ally ? [] : ["summon" as const, "common" as const])] as const);
  const classOpts = cat.classes.map((c) => ({ slug: c.s, name: classLabel(c, lang), img: c.img }));
  const num = (v: string, max = 9999) => Math.max(-max, Math.min(max, Math.round(Number(v)) || 0));
  // A jump aims at a free cell: the button that casts on the dummy has no use then.
  const toCell = !!spell && (!!spell.trap || spell.status === "summon" || spell.status === "gift" || refusal(spell, dummy) === "occupied" || !!spell.freeCell || (!!spell.lance && !!lance));
  const why = !spell ? null : toCell && deep(spell) ? limit(spell, false) : toCell ? (limit(spell, false) ?? (spell.status === "summon" && spell.summon!.rows[0].over.length === 0 && (creatureOf(spell.summon!.rows[0].id, spell.summon!.rows[0].rank)?.slot ?? 0) > Math.max(0, room) ? "summons" as const : null)) : refusal(spell, selfOnly(spell) ? aimOf(spell, self) : dummy);
  const preview = spell && spell.hits.length ? spellHit(spell.hits, spell.status === "random", atk, tgt, { melee: dist(self, dummy) <= 1, weapon: !!spell.weapon, base: total(bonus, "base", spell.id) + (spell.perHead?.n ?? 0), mp: share }) : null;
  const previewCrit = spell && spell.crit.length ? spellHit(spell.crit, spell.status === "random", atk, tgt, { melee: dist(self, dummy) <= 1, crit: true, weapon: !!spell.weapon, base: total(bonus, "base", spell.id) + (spell.perHead?.n ?? 0), mp: share }) : null;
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
  const perSpell = spellTotals(strikes);
  const all = perSpell.reduce((n, s) => n + s.avg, 0);
  /** What each spell dealt since the start, and its share. */
  const spellBars = (most: number) => (
    <ol className="space-y-1.5 text-[13px]">
      {perSpell.slice(0, most).map((s) => (
        <li key={s.name} className="flex items-center gap-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {s.img ? <img src={s.img} alt="" width={24} height={24} className="size-6 shrink-0 rounded" /> : <span className="w-6 shrink-0" />}
          <span className="min-w-0 flex-1">
            <span className="flex justify-between gap-2"><span className="truncate" title={s.name}>{s.name}{s.count > 1 && <span className="text-muted-foreground"> ×{s.count}</span>}</span><b className="shrink-0 tabular-nums">≈ {s.avg}</b></span>
            <span className="mt-0.5 block h-1.5 overflow-hidden rounded-full bg-white/10" aria-hidden><span className="block h-full rounded-full bg-info transition-[width] duration-500" style={{ width: `${(s.avg / all) * 100}%` }} /></span>
          </span>
        </li>
      ))}
    </ol>
  );
  const journal = (
    <>
      {log.length === 0 ? (
            <p className="mt-1 text-sm text-muted-foreground">{t("poutchLogEmpty")}</p>
          ) : (
            <ol tabIndex={0} aria-label={t("poutchJournal")} aria-live="polite" className="min-h-0 flex-1 overflow-y-auto overscroll-contain pr-1 text-sm">
              {log.map((l, i) => {
                const shots = l.turn !== log[i - 1]?.turn ? strikes.filter((c) => c.turn === l.turn) : null;
                return (
                  <li key={l.n}>
                    {shots && (
                      <p className="sticky top-0 z-[1] flex justify-between gap-3 bg-[#160d12] py-1.5 font-semibold">
                        <span>{t("poutchRound", { n: l.turn })}</span>
                        {shots.length > 0 && <span className="tabular-nums">{t("poutchRoundTotal", { ap: shots.reduce((n, c) => n + (c.kind === "cast" && c.by === 0 ? c.ap : 0), 0), n: fmt(add(shots)) })}</span>}
                      </p>
                    )}
                    <div className="flex items-start gap-2 py-1">
                      {l.kind === "cast" ? (
                        <>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={l.img} alt="" width={24} height={24} className="size-6 shrink-0 rounded" />
                          <span className="min-w-0 flex-1 pt-[3px] leading-tight">
                            <span className="block font-medium wrap-anywhere">{l.name}</span>
                            <span className="block text-xs text-muted-foreground">
                              {[l.ally && nameOfAlly({ creature: l.ally.creature, spell: l.spell }), `${l.ap} ${t("stat.ap")}`, l.born && t("poutchBorn", { name: l.born.name, n: l.born.count }), l.laid ? t("poutchTrapLaid") : l.put ? t(l.put === "trap" ? "poutchTrapLaid" : l.put === "glyph" ? "poutchGlyphLaid" : "poutchLaid") : l.range ? (same(l.aim, l.to) ? null : t("poutchByZone")) : l.born || l.gave.length || l.told?.length || l.push || l.moved.swapped || l.moved.dummy || l.moved.me || l.moved.held ? null : t("poutchNoTarget"), l.moved.swapped && t("poutchSwapped"), l.moved.held && t(`poutchHeld_${l.moved.held}`), l.moved.dummy > 0 && t("poutchShifted", { n: l.moved.dummy }), l.moved.me > 0 && t(l.by ? "poutchItShifted" : "poutchMeShifted", { n: l.moved.me }), l.push > 0 && t("poutchCrash", { n: l.push }), ...(l.told ?? []), ...tidy(l.gave).filter((g, k, all) => k === all.findIndex((o) => o.n === g.n)).map((g) => `${g.who === DUMMY ? `${t("poutchOnDummy")}${t("koliColon")}` : ""}${buffText(g)} (${whenText(g)})`)].filter(Boolean).join(", ")}
                            </span>
                          </span>
                          {!l.range && l.push > 0 && <b className="flex shrink-0 items-center gap-1.5 text-[15px] tabular-nums"><StatIcon k="pushDmg" />{l.push}</b>}
                          {l.range && (
                            <span className="shrink-0 text-right leading-tight tabular-nums">
                              <b className="flex items-center justify-end gap-1.5 text-[15px]">{l.el && <StatIcon k={EL_STAT[l.el]} />}{fmt({ min: l.range.min + l.push, max: l.range.max + l.push })}</b>
                              {l.crit && <span className="block text-xs text-muted-foreground">{t("poutchCritShort", { n: fmt(l.crit) })}</span>}
                            </span>
                          )}
                        </>
                      ) : l.kind === "trap" ? (
                        <>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={l.img} alt="" width={24} height={24} className="size-6 shrink-0 rounded ring-2 ring-mustard" />
                          <span className="min-w-0 flex-1 pt-[3px] leading-tight">
                            <span className="block font-medium wrap-anywhere">{l.name}</span>
                            <span className="block text-xs text-muted-foreground">
                              {[t(`poutchTrapBy_${typeof l.sprung.by === "number" ? "ally" : l.sprung.by}`), l.sprung.went > 0 && t("poutchShifted", { n: l.sprung.went }), l.sprung.meWent > 0 && t("poutchMeShifted", { n: l.sprung.meWent }), l.push > 0 && t("poutchCrash", { n: l.push }), l.sprung.mp > 0 && t("poutchTrapMp", { n: l.sprung.mp }), l.sprung.taken && buffText({ stat: "taken", value: l.sprung.taken.n })].filter(Boolean).join(", ")}
                            </span>
                          </span>
                          {(l.range || l.push > 0) && <b className="flex shrink-0 items-center gap-1.5 text-[15px] tabular-nums"><StatIcon k={l.range && l.el ? EL_STAT[l.el] : "pushDmg"} />{fmt(add([l]))}</b>}
                        </>
                      ) : l.kind === "effect" || l.kind === "told" ? (
                        <>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          {l.img ? <img src={l.img} alt="" width={24} height={24} className="size-6 shrink-0 rounded" /> : <span className="w-6 shrink-0" />}
                          <span className="min-w-0 flex-1 pt-[3px] leading-tight"><span className="block font-medium wrap-anywhere">{l.name}</span><span className="block text-xs text-muted-foreground">{l.kind === "told" ? l.text : t("poutchEffect")}</span></span>
                          {l.kind === "effect" && <b className="shrink-0 text-[15px] tabular-nums">{fmt(l.range)}</b>}
                        </>
                      ) : l.kind === "gone" ? (
                        <>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={l.img} alt="" width={24} height={24} className="size-6 shrink-0 rounded opacity-60 grayscale" />
                          <span className="min-w-0 flex-1">{l.into ? t("poutchInto", { name: l.name, into: l.into }) : t("poutchGone", { name: l.name })}</span>
                        </>
                      ) : (
                        <>
                          <span className="grid w-6 shrink-0 place-items-center pt-0.5 text-muted-foreground">{l.kind === "walk" ? <Footprints className="size-3.5" aria-hidden /> : <Move className="size-3.5" aria-hidden />}</span>
                          <span className="min-w-0 flex-1 pt-0.5 text-xs text-muted-foreground">{l.kind === "walk" ? (l.by ? t("poutchWalkedBy", { name: l.name }) : t("poutchWalked")) : t("poutchDummyMoved")}</span>
                          {l.kind === "walk" && <span className="text-xs text-muted-foreground tabular-nums">{l.mp} {t("stat.mp")}</span>}
                        </>
                      )}
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
    </>
  );
  /** The player, then its summons that have a turn. */
  const strip = [0, ...turnsOf(duel, 0).map((u) => u.id)].flatMap((id, i): TurnFace[] => {
    const u = unitOf(duel, id);
    const a = allies.find((x) => x.n === id);
    if (!u) return [];
    const name = a ? nameOfAlly(a) : t("poutchYou");
    const on = !!spell && !!pointed && same(pointed, u.at);
    return [{ id, rank: i + 1, img: a ? imgOf(a) : (info?.img ?? ""), hp: a || blood ? u.hp : u.max, max: u.max, side: 0, playing: id === who, aimed: on, label: `${name}, ${Math.round(a || blood ? u.hp : u.max)} ${t("poutchHp")}, ${t("koliOrder", { n: i + 1 })}` }];
  });
  const TITLES: Record<Open, string> = { fighter: t("koliFighters"), gear: t("poutchGear"), map: t("poutchMap"), journal: t("poutchJournal"), setup: t("poutchSetup"), spell: ally && !spell ? nameOfAlly(ally) : t("poutchSpellDetail"), best: t("poutchBest"), compare: t("poutchCompare") };
  const toggle = (k: Open) => setOpen(open === k ? null : k);
  const gearOn = (tab: GearTab) => { setGearTab(tab); setOpen("gear"); };
  const opener = (k: Open, Icon: LucideIcon, className?: string) => <button type="button" onClick={() => toggle(k)} aria-expanded={open === k} aria-label={TITLES[k]} title={TITLES[k]} className={cn(ICON_BUTTON, className)}><Icon className="size-5" aria-hidden /></button>;
  const grip = !ally && spells.some((s) => s.lance) ? gripIn(duel, unit) : null;
  const help = tool === "play" && spell && pinned && pointed && !selfOnly(spell) ? t("poutchHelpConfirm") : tool === "dummy" ? t("poutchHelpDummy") : tool === "wall" ? t("poutchHelpWall") : spell ? (grip && spell.lance && onLanceOnly(spell, grip) ? t("poutchHelpLance") : spell.lance && deedsOf(spell).includes("lays") && toCell ? t("poutchHelpLay") : spell.trap ? t("poutchHelpTrap") : spell.status === "summon" ? t(spell.summon!.rows[0].over.length ? "poutchHelpTree" : "poutchHelpSummon") : spell.status === "gift" ? t("poutchHelpGift") : selfOnly(spell) ? t(allies.length && spell.range.max > 0 ? "poutchHelpSelfOrAlly" : "poutchHelpSelf") : t(!spell.weapon ? "poutchHelpCast" : can(spell) ? "poutchHelpStrike" : "poutchWeaponNoSim")) : t(ally ? "poutchHelpAlly" : "poutchHelpWalk");
  const damage = !expected ? null : (expected.range || expected.push || expected.chain.some((c) => c.range || c.push)) ? `≈ ${add([expected, ...expected.chain]).avg}` : null;

  return (
    <FullPage label={t("poutchTitle")}>
      <PoutchBoard field={field} insets={{ top: topH, bottom: dockH }} me={me} dummy={dummy} walls={walls} tint={tint} onCell={tap} aim={pointed} carried={trail.carried} lifted={new Set([0, DUMMY, ...allies.map((a) => a.n)].filter((n) => unitOf(duel, n)?.on != null))} who={who} onAlly={() => tool === "play" && !spell}
            allies={allies.map((a) => ({ n: a.n, rank: strip.find((f) => f.id === a.n)?.rank, at: a.at, img: imgOf(a), art: creatureArt(a.creature.id), label: nameOfAlly(a), object: isObject(a), lance: a.creature.id === LANCE, glow: glowOf(duel, unitOf(duel, a.n)), draw: a.creature.id, leaf: a.creature.rank >= 2 || a.born < turn }))}
            states={new Map([0, DUMMY, ...allies.map((a) => a.n)].map((n) => { const u = unitOf(duel, n); return [n, u ? [...heldIcon(duel, u), ...STATE_KINDS.filter((k) => u.is[k]).map((k) => ICON[k] ?? k)] : []]; }))}
            land={expected ? { others: [...expected.end.allies.filter((b) => !allies.some((a) => a.n === b.n && same(a.at, b.at))).map((b) => b.at), ...(expected.born?.put ?? [])], me: same(expected.end.me, me) ? null : expected.end.me, dummy: same(expected.end.dummy, dummy) || expected.end.carried ? null : expected.end.dummy } : null}
            onDummy={tool === "play" && !!spell && !selfOnly(spell) && refusal(spell, dummy) === null}
            onAim={(c) => setAimed((old) => (c && old && same(c, old) ? old : c))}
            traps={[...groundMarks(duel, nameOf, (n, out) => (out ? t("poutchGate", { n, out }) : t("poutchGateShut", { n }))), ...grounds.map((g) => ({ n: g.n, at: g.at, cells: field.cells.filter((c) => onGround(g, c)), color: glyphColor(g, myAtk), label: nameOf(g.spell), glyph: "me" as const })), ...later.map((l, i) => ({ n: 9000 + i, at: l.at, cells: field.cells.filter((c) => dist(c, l.at) <= 2), color: ALLY_COLOR, label: nameOf(l.spell), glyph: "me" as const })), ...[...traps, ...(spell?.trap && aim ? [{ n: 0, at: aim, spell: spell.id, kind: spell.trap }] : [])].map((l) => ({ n: l.n, at: l.at, cells: field.cells.filter((c) => covers(l, c)), color: trapColor(l.kind, myAtk), label: nameOf(l.spell), art: trapArtOf(l.spell), icon: giverOf(l.spell)?.img }))]}
            forecasts={damage ? [{ at: dummy, text: damage }] : []}
            cls={cls} sex={(build as Build | null)?.sex ?? "m"} icons={icons} fx={fx} labels={{ board: t("poutchGrid"), me: t("sheetFigure"), whole: t("poutchWholeMap"), close: t("poutchZoom"), tokens: t("poutchTokens"), figures: t("poutchFigures") }} faces={{ me: cat?.classBySlug.get(cls)?.img }} />
      {queue.length > 0 && <After key={queue.length} ms={750} onDone={playNext} />}
      {fallen && <After key={`f${acting}`} ms={700} onDone={endTurn} />}

      <div ref={topRef} className="pointer-events-none absolute inset-x-0 top-0 z-10">
      <header className="fight-top flex flex-wrap items-start gap-2 [&>*]:pointer-events-auto">
        <LeaveFight />
        <div className={cn(GLASS, "fight-life flex h-11 min-w-0 items-center gap-3 px-3")}>
          <div className="min-w-0 flex-1 space-y-1">
            <p className="flex items-baseline justify-between gap-x-2 text-xs"><span className="fight-name truncate font-semibold">{t("poutchDummy")}</span><span className="whitespace-nowrap tabular-nums">{left[0] === left[1] ? left[0] : fmt({ min: left[0], max: left[1] })} / {hpMax} {t("poutchHp")}</span></p>
            <div className="relative h-2.5 overflow-hidden rounded-full bg-white/15" aria-hidden>
              <span className="absolute inset-y-0 left-0 rounded-full bg-danger/40 transition-[width] delay-200 duration-500" style={{ width: `${(left[1] / hpMax) * 100}%` }} />
              <span className="absolute inset-y-0 left-0 rounded-full bg-danger transition-[width] delay-200 duration-500" style={{ width: `${(left[0] / hpMax) * 100}%` }} />
            </div>
          </div>
          <p className="shrink-0 text-center leading-none"><span className="block text-xs text-muted-foreground">{t("poutchTurnWord")}</span><b className="text-lg leading-none tabular-nums">{turn}</b></p>
        </div>
        <button type="button" onClick={() => setLobby(newSetup({ cls, buildId, sex: (build as Build | null)?.sex ?? "m" }, builds, cat, arenaId))} aria-label={`${t("koliChoose")} : Poutch`} title={t("koliChoose")} className={cn(ICON_BUTTON, "fight-mode flex w-auto items-center gap-1 px-2 lg:gap-2 lg:px-3")}><Swords className="size-5 max-sm:hidden" aria-hidden /><span className="text-sm font-bold">Poutch</span><ChevronDown className="size-4 shrink-0" aria-hidden /></button>
        <button type="button" onClick={() => (open === "gear" ? setOpen(null) : gearOn("stuff"))} aria-expanded={open === "gear"} aria-label={`${t("poutchGear")} : ${info ? classLabel(info, lang) : ""}, ${build ? buildName(build, lang) : t("poutchNoGear")}`} className={cn(GLASS, "fight-gear flex h-11 min-w-0 items-center gap-2 px-2 text-left hover:border-white/50 aria-expanded:border-info")}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {info ? <img src={info.img} alt="" width={28} height={28} className="size-7 shrink-0 object-contain" /> : <Shirt className="size-5" aria-hidden />}
          <span className="min-w-0 flex-1 leading-tight"><b className="block truncate text-[13px]">{info ? classLabel(info, lang) : t("pickClass")}</b><span className="block truncate text-xs text-muted-foreground">{build ? buildName(build, lang) : t("poutchNoGear")}</span></span>
          <ChevronDown className="size-4 shrink-0" aria-hidden />
        </button>
        <button type="button" onClick={() => toggle("map")} aria-expanded={open === "map"} aria-label={`${t("poutchMap")} : ${arena ? t("poutchArena", { n: arena.name }) : t("poutchTraining")}`} title={t("poutchMap")} className={ICON_BUTTON}><MapIcon className="size-5" aria-hidden /></button>
        {opener("journal", ScrollText, "xl:hidden")}
        {opener("setup", SlidersHorizontal)}
        <button type="button" onClick={() => { setMute(!muted); setMuted(!muted); if (muted) playSound("bonus"); }} aria-pressed={!muted} aria-label={t("poutchSound")} title={t(muted ? "poutchSoundOff" : "poutchSoundOn")} className={cn(ICON_BUTTON, "aria-pressed:border-white/15")}>{muted ? <VolumeX className="size-5" aria-hidden /> : <Volume2 className="size-5" aria-hidden />}</button>
        <FullScreenButton labels={{ on: t("poutchFullOn"), off: t("poutchFullOff") }} className="max-sm:hidden" />
      </header>
      {strip.length > 1 && <TurnStrip label={t("koliSummons")} faces={strip} onAim={(id) => { const b = id !== null && spell ? everyone.find((x) => x.n === id) : null; setAimed(b ? b.at : null); }} onPick={(id, touch) => { const b = everyone.find((x) => x.n === id); if (!b) return; if (spell && tool === "play") return tap(b.at, touch); setFace(id); setOpen("fighter"); }} />}
      </div>

      {hits.length > 0 && (
        <section aria-label={t("poutchByRound")} style={{ top: topH + 8 }} className={cn(GLASS, "absolute right-3 z-10 w-[210px] space-y-2 p-3 max-lg:hidden")}>
          <h2 className="text-sm font-bold">{t("poutchByRound")}</h2>
          {roundBars}
          <h2 className="pt-1 text-sm font-bold">{t("poutchBySpell")}</h2>
          {spellBars(5)}
          <button type="button" onClick={() => toggle("compare")} className="h-10 w-full rounded-lg border border-white/20 text-[13px] font-semibold hover:border-white/50">{t("poutchCompare")}</button>
        </section>
      )}

      {/* Not in the bar below: a log that grows must not push the arena up. */}
      <section aria-label={t("poutchJournal")} className={cn(GLASS, "absolute bottom-3 left-3 z-10 flex max-h-[46dvh] min-h-0 w-[19rem] flex-col bg-[#160d12] p-3 pr-2 max-xl:hidden")}>
        <h2 className="mb-1 flex items-center gap-2 text-sm font-bold"><ScrollText className="size-4" aria-hidden />{t("poutchJournal")}</h2>
        {journal}
      </section>

      <div ref={dockRef} className="fight-dock absolute inset-x-0 bottom-0 z-10">
        <div className="fight-info flex min-h-11 min-w-0 items-center gap-2">
          {spell ? (
            <>
              <button type="button" onClick={() => toggle("spell")} aria-expanded={open === "spell"} aria-label={`${t("poutchSpellDetail")} : ${spell.name[en]}`} className="flex min-h-11 min-w-0 flex-1 items-center gap-2 text-left leading-tight">
                <Info className="size-5 shrink-0 text-info-text" aria-hidden />
                <span className="min-w-0 flex-1"><b className="block truncate text-sm leading-4">{spell.name[en]}</b><span className={cn("line-clamp-2 text-xs leading-[14px]", why ? "text-mustard-text" : "text-muted-foreground")} aria-live="polite">{why && can(spell) ? t(`poutchWhy_${why}`) : help}</span></span>
              </button>
              {twin && <VariantButton to={twin} onClick={() => { edit(build, cls, { spells: pickOf(choices, new Set(spells.map((s) => s.id)), twin.id), deck: swapped(choices, build?.cls === cls ? build.deck : undefined, twin.id) }, "spells", setBuildId); setSel(twin.id); }} />}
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
          {grip && <LanceState grip={grip} />}
          {blood && !ally && <PainState level={unit.pain} hp={unit.hp} max={unit.max} onLife={(pct) => { remember(); setQueue([]); setLife({ ...lifeAt(sheet.life, pct), full: sheet.life }); }} />}
          <div className={cn("items-center gap-1 max-lg:flex-wrap lg:flex", filters ? "flex" : "hidden")}>
          <FamilyTabs ground={spells.some((s) => s.glyphs.length)} className="min-w-0 max-lg:w-full" tabs={families} value={tab === "common" ? "common" : family} onChange={(f) => { setTab(f === "common" ? "common" : "class"); setFamily(f === "common" ? "all" : f); }} />
          </div>
          <div className="flex gap-1.5">
            <div className="flex min-w-12 shrink-0 flex-col gap-1.5">
              {!ally && <WeaponButton weapon={weapon} on={!!weapon && sel === weapon.id} hold={weapon ? holdOf(weapon) : { why: null, left: 0 }} bind={tips.bind} onPick={() => { if (!weapon) return; pick(sel === weapon.id ? null : weapon.id); setTool("play"); }} />}
              <button type="button" onClick={() => setFilters(!filters)} aria-expanded={filters} aria-label={t("poutchFamily")} title={t("poutchFamily")} className="grid h-11 w-11 shrink-0 place-items-center rounded-lg border border-white/20 aria-expanded:border-info lg:hidden"><ListFilter className={cn("size-5", (family !== "all" || tab === "common") && "text-info-text")} aria-hidden /></button>
              {!ally && <MySpells onClick={() => gearOn("spells")} />}
            </div>
            {ally && !shown.length && <p className="self-center py-3 text-sm text-muted-foreground">{t(ally.creature.spells.length ? "poutchNoneHere" : "poutchPassive")}</p>}
            <SpellList can={can} families={duelFamiliesOf} spells={shown} sel={sel} onPick={(s) => { pick(sel === s.id ? null : s.id); setTool("play"); }} holdOf={holdOf} bind={tips.bind} costOf={costOf} onChange={ally ? undefined : () => gearOn("spells")} />
          </div>
        </section>

        <div className="fight-points flex gap-1.5">
          <span className="flex h-11 min-w-0 flex-1 items-center justify-center gap-1 overflow-hidden rounded-lg bg-[#17305c] px-2 text-lg font-extrabold text-white tabular-nums"><StatIcon k="ap" />{Math.floor(ap)}<small className="text-xs">{t("stat.ap")}</small></span>
          <span className="flex h-11 min-w-0 flex-1 items-center justify-center gap-1 overflow-hidden rounded-lg bg-[#174b30] px-2 text-lg font-extrabold text-white tabular-nums"><StatIcon k="mp" />{Math.floor(mp)}<small className="text-xs">{t("stat.mp")}</small></span>
        </div>

        <div className="fight-turn flex min-w-0 flex-wrap items-center gap-1.5">
          <button type="button" onClick={() => toggle("best")} aria-expanded={open === "best"} aria-label={t("poutchBest")} title={t("poutchBest")} className={cn(ICON_BUTTON, "fight-best gap-2 px-2 text-[13px] leading-tight font-bold")}><Zap className="size-5" aria-hidden /><span className="fight-word">{t("poutchBest")}</span></button>
          <button type="button" onClick={undo} disabled={!past.length} aria-label={t("poutchUndo")} title={t("poutchUndo")} className={cn(ICON_BUTTON, "disabled:opacity-40")}><Undo2 className="size-5" aria-hidden /></button>
          <button type="button" onClick={() => restart()} aria-label={t("poutchReset")} title={t("poutchReset")} className={cn(ICON_BUTTON, "fight-reset")}><RotateCcw className="size-5" aria-hidden /></button>
          <button type="button" onClick={endTurn} className="fight-end btn-press h-11 min-w-0 flex-1 bg-brand px-2 text-sm leading-tight font-bold text-on-brand lg:h-14 lg:basis-full lg:text-lg">{t("poutchEndTurn")}</button>
        </div>
      </div>

      {tips.tip && told && (
        <TipCard key={tips.tip.id} tip={tips.tip} label={told.name[en]} onClose={tips.close}>
          <SpellCard spell={blood && deep(told) ? heldIn(duel, unit, told) : told} short={!tips.tip.touch} cells={told.trap ? FIELD.filter((c) => covers({ at: START_ME, kind: told.trap! }, c)).length : 0}
            now={{ cost: costOf(told), max: maxOf(told), self: selfOnly(told), atk: worn, crit: critNow, base: total(bonus, "base", told.id), can: can(told), ...holdOf(told) }} />
        </TipCard>
      )}

      {open && (
        <Panel key={open} title={TITLES[open]} close={t("close")} onClose={() => !picking && setOpen(null)}>
          {open === "gear" && (
            <>
              <SegmentedButtons label={t("poutchGear")} value={gearTab} onChange={setGearTab} items={[{ id: "stuff", label: t("gearTabStuff") }, { id: "items", label: t("gearTabItems") }, { id: "spells", label: t("gearTabSpells") }]} />
              {gearTab === "spells" && cat && <SpellPicker narrow build={{ ...newBuild(""), ...(build as Build | null), cls, spells: !build?.cls || build.cls === cls ? build?.spells : undefined, deck: build?.cls === cls ? build.deck : undefined }} name={build ? buildName(build, lang) : ""} cat={cat} onChange={(l) => edit(build, cls, l, "spells", setBuildId)} />}
              {gearTab === "items" && cat && <WornItems build={build as Build | null} cat={cat} onPicking={setPicking} onChange={(b) => { edit(build, cls, { slots: b.slots, exo: b.exo, rune: b.rune, draco: b.draco, hand: b.hand, forged: b.forged }, "items", setBuildId); setSpent({ ap: 0, mp: 0 }); }} />}
              {gearTab === "stuff" && <>
              <ClassPicker names label={t("class")} classes={classOpts} value={cls} onChange={(v) => { setCls(v); setTab("class"); setQueue([]); act(0); setKept(null); setTraps([]); setAllies([]); setGrounds([]); setLater([]); setLife(null); if (buildId && !suits(build, v)) setBuildId(firstBuild(v, cat)); }} />
              <GearPicker onPaste={wearList} pasted={buildId === PASTED && pasted ? pasted.read : null} onSave={keepList}>{cat && <GearChoice key={cls} value={buildId} cls={cls} cat={cat} saved={saved} pasted={pasted?.build} onChoose={(id) => { chooseBuild(id); setOpen(null); }} />}</GearPicker>
              {build && (saved.some((b) => b.id === buildId) || (buildId === PASTED && pasted && (!pasted.read || pasted.changed))) && <Link href={buildId === PASTED && !pasted?.changed ? "/dofus/la-forge" : forgeHref(build, cls, saved, lang)} className="inline-flex min-h-11 items-center text-sm font-medium underline underline-offset-2">{t("poutchBackToBuild")}</Link>}
              {buildId === PASTED && pasted?.changed && !pasted.read && <button type="button" onClick={keepList} className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg border border-border px-4 text-sm font-medium hover:bg-muted"><Save className="size-4" aria-hidden />{t("poutchKeep")}</button>}
              {(officialArt(cls, (build as Build | null)?.sex ?? "m") || figureUrl(cls, (build as Build | null)?.sex ?? "m")) && <p className="text-xs text-muted-foreground">{t("artCredit")}</p>}
              </>}
              <AnkamaCredit />
            </>
          )}
          {open === "fighter" && (() => {
            const u = unitOf(duel, face);
            const a = allies.find((x) => x.n === face);
            if (!u || (face && !a)) return <p className="text-sm">{t("koliSummonGone")}</p>;
            return (
              <>
                <FighterSheet unit={a || blood ? u : { ...u, hp: u.max }} sheet={a ? null : sheet} active={duel.active.filter((x) => x.who === u.id)} points={{ ap: u.ap, mp: u.mp }} room={a ? null : Math.max(0, room)} name={a ? nameOfAlly(a) : t("poutchYou")} gear={a ? t("koliSummonOf", { name: info ? classLabel(info, lang) : "" }) : build ? buildName(build, lang) : t("poutchNoGear")} img={a ? imgOf(a) : (info?.img ?? "")} />
                {a && <button type="button" onClick={() => { setOpen(null); dismiss(a); }} className="h-11 w-full rounded-lg border border-border px-3 text-sm hover:bg-muted">{t("poutchDismiss")}</button>}
                <p className="text-xs text-muted-foreground">{t("poutchProvisionalNote")}</p>
              </>
            );
          })()}
          {open === "map" && <><ArenaPicker value={arenaId} onChange={chooseArena} /><AnkamaCredit /></>}
          {open === "journal" && (
            <>
              {hits.length > 0 && <section aria-label={t("poutchByRound")} className="space-y-2"><h3 className="text-sm font-bold">{t("poutchByRound")}</h3>{roundBars}<h3 className="pt-1 text-sm font-bold">{t("poutchBySpell")}</h3>{spellBars(20)}</section>}
              <button type="button" onClick={() => setOpen("compare")} className="h-11 w-full rounded-lg border border-white/20 text-sm font-semibold">{t("poutchCompare")}</button>
              {journal}
              <AnkamaCredit />
            </>
          )}
          {open === "compare" && <div className="space-y-3">
          <p className="text-sm text-muted-foreground">{t("poutchCompareHint")}</p>
          {cat && <GearChoice key={cls} value={rival} cls={cls} cat={cat} saved={saved} pasted={pasted?.build} onChoose={setRival} />}
          {theirs && otherSheet && round.length === 0 && <p className="text-sm">{t("poutchCompareFirst")}</p>}
          {theirs && otherSheet && round.length > 0 && (() => {
            const top = Math.max(1, mine.avg, theirs.avg);
            const gap = mine.avg ? Math.round((theirs.avg / mine.avg - 1) * 100) : 0;
            return (
              <div className="space-y-2.5 text-sm">
                {[{ id: "a", name: build ? buildName(build, lang) : t("poutchNoGear"), r: mine, on: theirs.avg <= mine.avg }, { id: "b", name: other ? buildName(other, lang) : "", r: theirs, on: theirs.avg >= mine.avg }].map((x) => (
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
                  <SpellRules spell={spell} cost={costOf(spell)} max={maxOf(spell)} self={selfOnly(spell) && !(allies.length && spell.range.max > 0)} />
                </div>
                {can(spell) && !toCell && (
                  <button type="button" onClick={() => { setOpen(null); cast(spell, selfOnly(spell) ? aimOf(spell, self) : dummy); }} disabled={!!why} className="btn-press h-11 shrink-0 bg-brand px-4 text-sm font-bold text-on-brand disabled:opacity-40">{t(spell.weapon ? "poutchStrike" : "poutchCastShort")}</button>
                )}
              </div>
              {why && can(spell) && <p className="text-sm font-medium text-mustard-text">{t(`poutchWhy_${why}`)}</p>}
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
              {spell.lance && <LanceNotes spell={spell} atk={atk} />}
              <DamageNotes spell={spell} atk={worn} />
              {can(spell) && <EffectDetail spell={spell} atk={worn} />}
              {spell.trap && (
                <>
                  {trapPreview && <p className="rounded-lg bg-muted/60 p-2 text-xs text-muted-foreground">{t("poutchTrapCentre")}<b className="block text-lg leading-tight tabular-nums text-foreground">{fmt(trapPreview)}</b></p>}
                  <TrapDetail trap={spell.trap} atk={atk} cells={FIELD.filter((c) => covers({ at: START_ME, kind: spell.trap! }, c)).length} />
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
              {spell.dies && <p className="text-xs text-muted-foreground">{t("poutchDies")}</p>}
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
              {spell.status === "partial" && !deep(spell) && <p className="text-xs text-muted-foreground">{t("poutchPartial")}</p>}
              {spell.status === "random" && <p className="text-xs text-muted-foreground">{t("poutchRandom")}</p>}
              {spell.unsureBuffs && partly(spell) && <p className="text-xs text-muted-foreground">{t("poutchUnsure")}</p>}
              {spell.hits.some((h) => !zoneKnown(h.shape)) && <p className="text-xs text-muted-foreground">{t("poutchZoneUnknown")}</p>}
              {!!spell.weapon?.others.length && (
                <div className="space-y-1 text-xs text-muted-foreground"><p>{t("poutchWeaponOthers")}</p><EffectList inline meta={cat.meta} effects={spell.weapon.others} lang={lang} /></div>
              )}
              {spell.weapon && spell.status === "no" && <p className="text-sm text-muted-foreground">{t("poutchWeaponNoSim")}</p>}
              {spell.needs === "evolved" && <p className="text-sm text-muted-foreground">{t("poutchEvolved")}</p>}
              {!spell.weapon && !can(spell) && spell.status === "no" && <p className="text-sm text-muted-foreground">{spell.text[en]} {t(ally ? "poutchNoSimSummon" : "poutchNoSim")}</p>}
            </div>
          )}
              {active.length > 0 && (
            <ul className="flex flex-wrap gap-1.5" aria-label={t("poutchActive")}>
              {tidy(active).map((a, i) => (
                <li key={i} className="inline-flex items-center gap-1 rounded-full border border-success/50 bg-success/10 px-2.5 py-0.5 text-xs"><StatIcon k={ICON[a.stat] ?? a.stat} className="size-3.5" /><span><b>{buffText(a)}</b>, {a.who === DUMMY ? `${t("poutchOnDummy")}, ` : a.who && a.stat !== "taken" && allies.some((x) => x.n === a.who) ? `${nameOfAlly(allies.find((x) => x.n === a.who)!)}, ` : ""}{nameOf(a.root ?? a.spell)}, {whenText(a)}</span></li>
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
          {([["push", "pushRes", 999], ["crit", "critRes", 999], ["melee", "meleeRes", 100], ["ranged", "rangedRes", 100]] as const).map(([k, stat, most]) => (
            <label key={k} className="grid grid-cols-[1fr_110px] items-center gap-2 text-sm"><StatText k={stat}>{t(`stat.${stat}`)}{most === 100 && " (%)"}</StatText>
              <input inputMode="numeric" value={res[k]} onChange={(e) => setRes({ ...res, [k]: num(e.target.value, most) })} className={cn(FIELD_CLS, "text-right")} />
            </label>
          ))}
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
      {lobby && <FightLobby mode="poutch" first={lobby} cat={cat} builds={builds} saved={saved} onPoutch={() => setLobby(null)} onEdit={edit} onStart={(x) => onFight(x, pasted?.build ?? null)} onClose={() => setLobby(null)} />}
    </FullPage>
  );
}
