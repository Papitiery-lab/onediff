"use client";

/* A Kolizeum fight against the computer, on the same board and with the same bars as the Poutch. */
import { useEffect, useMemo, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { ChevronDown, Dices, FastForward, Info, ListFilter, RotateCcw, ScrollText, Shield, Swords, Trophy, Volume2, VolumeX, Zap } from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "@/components/common/toaster";
import { className as classLabel, type Catalog } from "../catalog-lite";
import { creatureArt } from "../ankama-art";
import { buildName } from "../gallery";
import { itemIcon, type Build } from "../model";
import { AnkamaCredit } from "./ankama-credit";
import { ARENAS, startsOf } from "../poutch/arenas";
import { firstAnswer } from "../poutch/ask";
import { think as thinkHere, type Act } from "../poutch/brain";
import type { Answer, Question } from "../poutch/brain.worker";
import { total } from "../poutch/bonus";
import { joined } from "../poutch/duel-effects";
import { gripIn, heldIn, lanceIn, across, aimIn, birthsIn, bumped, castIn, costIn, foesOf, friendsOf, heroId, homeOnly, limitIn, maxRange, newDuel, onGround, reachIn, refusalIn, roadsOf, roomOf, sideOf, stepTurn, strikeIn, turnsOf, unitAt, unitOf, unitsOf, usable, veiled, walkIn, type Duel, type Note, type Unit } from "../poutch/duel";
import { homeHits } from "../poutch/duel-lance";
import { deedsOf, LANCE, onLanceOnly } from "../poutch/lance";
import { SACRIER } from "../poutch/blood";
import { PainState } from "./blood-ui";
import { LanceState } from "./lance-ui";
import { dist, inZone, key, same, TRAINING, type Cell } from "../poutch/grid";
import { covers } from "../poutch/moves";
import { atHand, heroOf, plays, redrawn, type AnyBuild, type Setup } from "../poutch/setup";
import { isMuted, playSound, setMuted, soundOf } from "../poutch/sounds";
import { worthIn } from "../poutch/order";
import { inBar, takenBy } from "../poutch/variants";
import { duelFamiliesOf, spellsOf, waitOf, type SimSpell } from "../poutch/spells";
import { FOES, iconsOf, useAllBuilds } from "./fight-builds";
import { FightJournal, type Line } from "./fight-journal";
import { LeaveFight, useBuildEditor, type BuildEditor } from "./fight-gear";
import { BestTurn, stepsOf } from "./best-turn";
import { FightLobby } from "./fight-lobby";
import { FighterSheet } from "./fighter-sheet";
import { FullPage, FullScreenButton, GLASS, ICON_BUTTON, Panel, useHeight } from "./full-screen";
import { trapArtOf } from "./creature-art";
import { PoutchBoard, type Fx, type Tint, type TrapMark } from "./poutch-board";
import { badgesOf } from "./state-badges";
import { After, BONUS_ICON, FamilyTabs, MySpells, SpellList, tidy, useBonusText, WeaponButton, type Tab } from "./spell-bar";
import { SpellCard } from "./spell-card";
import { glowOf, heldIcon } from "../poutch/vials";
import { floatsOf } from "./floats";
import { groundMarks } from "./ground-marks";
import { glyphColor, NOTE_COLOR, trapColor, useNoteText } from "./spell-effects";
import { EL_COLOR, StatIcon, StatText } from "./stat-icon";
import { TipCard, useTip } from "./tip";
import { TurnStrip, type TurnFace } from "./turn-strip";
import { useCatalog } from "./use-catalog";

/** Time given to the computer for a turn, and between two of its actions. */
const THINK = 1200;
const STEP = 950;
/** Quicker between two actions with four or six players, where most turns are the computer's. */
const TEAM_STEP = 700;
/** Both, once the player asked for quicker turns. Half the time to think costs it about one fight in fourteen. The choice stays for the next fights. */
const [FAST_THINK, FAST_STEP] = [600, 130];
const FAST_KEY = "1diff:dofus:rapide";
/** Times it may think again in a turn, when a draw of the dice spoils its plan. */
const PLANS = 3;

/** How much longer than its thinking time the computer may take before we do without it. */
const PATIENCE = 2500;

type Seat = { setup: Setup; onFight: (s: Setup, trial?: Build | null) => void; onPoutch: () => void };

export function DuelUi({ pasted, ...seat }: Seat & { pasted: Build | null }) {
  const t = useTranslations("Dofus");
  const cat = useCatalog();
  const [trial, setTrial] = useState(pasted);
  const { builds, saved, updateSaved, ready } = useAllBuilds(trial);
  const edit = useBuildEditor({ cat, saved, updateSaved, onTrial: setTrial });
  if (!cat || !ready) return <FullPage label={t("koliDuel")}><p className="grid h-full animate-pulse place-items-center text-muted-foreground">{t("loading")}</p></FullPage>;
  return <Fight cat={cat} builds={builds} saved={saved} edit={edit} {...seat} onFight={(s) => seat.onFight(s, trial)} />;
}

/** Asks the computer for its turn, and gives it after half a second at least (`least`): an instant answer reads as a glitch. */
function Thinking({ ask, least, onActs }: { least: number; ask: () => Promise<Act[]>; onActs: (l: Act[]) => void }) {
  const now = useRef({ ask, least, onActs });
  useEffect(() => { now.current = { ask, least, onActs }; });
  useEffect(() => {
    let live = true;
    let id: ReturnType<typeof setTimeout> | undefined;
    const from = performance.now();
    void now.current.ask().then((acts) => { if (live) id = setTimeout(() => now.current.onActs(acts), Math.max(0, now.current.least - (performance.now() - from))); });
    return () => { live = false; clearTimeout(id); };
  }, []);
  return null;
}

function Fight({ setup, onFight, onPoutch, cat, builds, saved, edit }: Seat & { edit: BuildEditor; cat: Catalog; builds: ReadonlyMap<string, AnyBuild>; saved: AnyBuild[] }) {
  const t = useTranslations("Dofus");
  const lang = useLocale() as "fr" | "en";
  const en = lang === "en" ? 1 : 0;
  const { buffText, whenText } = useBonusText();
  const noteText = useNoteText();
  const num = (n: number) => Math.round(n).toLocaleString(lang);
  const arena = ARENAS.find((a) => a.id === setup.arena) ?? null;
  const [d, setD] = useState<Duel>(() => {
    return newDuel({ heroes: setup.seats.map((f, i) => heroOf(f, builds, cat, plays(setup, i))), cells: startsOf(arena, setup.seats.length / 2), walls: arena?.walls ?? new Set(), field: arena?.field ?? TRAINING, roll: Math.random });
  });
  const team = setup.seats.length > 2;
  const [sel, setSel] = useState<number | null>(null);
  const [family, setFamily] = useState<Tab>("all");
  const [filters, setFilters] = useState(false);
  const [aimed, setAimed] = useState<Cell | null>(null);
  const [pinned, setPinned] = useState<Cell | null>(null);
  const [fx, setFx] = useState<Fx | null>(null);
  const [log, setLog] = useState<Line[]>([]);
  const [open, setOpen] = useState<"journal" | "fighters" | "spell" | "best" | null>(null);
  /** The turn the computer would play in the place of the player: only good for the fight it was worked out for. */
  const [advice, setAdvice] = useState<{ for: Duel; acts: Act[] | null } | null>(null);
  /** What is left of it to play, once the player asked for it. */
  const [auto, setAuto] = useState<Act[] | null>(null);
  /** The fighter touched on the board, shown first in the panel. */
  const [first, setFirst] = useState<number | null>(null);
  const [lobby, setLobby] = useState(false);
  /** The fighter under the mouse, and the side of the screen it is on. */
  /** The end panel, put aside to look at the board. */
  const [seenEnd, setSeenEnd] = useState(false);
  const [muted, setMute] = useState(false);
  const [fast, setFast] = useState(false);
  const think = fast ? FAST_THINK : THINK;
  /** The turn of the computer: how many times it thought, and what is left to play (null while it thinks). */
  const [npc, setNpc] = useState<{ plans: number; queue: Act[] | null }>({ plans: 1, queue: null });
  const [topRef, topH] = useHeight();
  const [dockRef, dockH] = useHeight();
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { setMute(isMuted()); try { setFast(localStorage.getItem(FAST_KEY) === "1"); } catch {} }, []);
  const hurry = () => { setFast(!fast); try { localStorage.setItem(FAST_KEY, fast ? "0" : "1"); } catch {} };

  const engine = useRef<Worker | null>(null);
  /** The worker did not answer once: the page thinks by itself until the end of the fight. */
  const silent = useRef(false);
  const start = () => {
    if (engine.current) return engine.current;
    const w = (engine.current = new Worker(new URL("../poutch/brain.worker.ts", import.meta.url), { type: "module" }));
    // Its file may be gone: known before the first question.
    w.addEventListener("error", () => { if (engine.current === w) { silent.current = true; engine.current = null; } });
    return w;
  };
  // Started with the fight, so that it is ready for the first turn of the computer.
  useEffect(() => {
    try { start(); } catch { silent.current = true; }
    return () => { engine.current?.terminate(); engine.current = null; };
  }, []);
  /** In a worker, so that the page never freezes; on the page itself when the worker is missing or says nothing. Its code is already there: nothing left to load. */
  const ask = async (): Promise<Act[]> => {
    const inWorker = () => new Promise<Act[]>((ok, no) => {
      const w = start();
      const id = performance.now();
      const hear = ({ data }: MessageEvent<Answer>) => { if (data.id !== id) return; w.removeEventListener("message", hear); ok(data.acts); };
      w.addEventListener("message", hear);
      w.addEventListener("error", no, { once: true });
      w.postMessage({ id, duel: d, ms: think, alone: true } satisfies Question);
    });
    const here = async () => thinkHere(d, { ms: think / 3, alone: true });
    const { acts, way } = await firstAnswer([...(silent.current ? [] : [{ ask: inWorker, wait: think + PATIENCE }]), { ask: here, wait: think + PATIENCE }]);
    if (!silent.current && way !== 0) { silent.current = true; engine.current?.terminate(); engine.current = null; }
    return acts;
  };

  /** Whose turn it is: a player, or one of its summons after it. */
  const now = d.acting ?? heroId(d.playing);
  // A summon that falls in its own turn: the turn goes by.
  const mine = plays(setup, d.playing) && d.over === null && !d.out.includes(d.playing) && !!unitOf(d, now);
  /** Whose spells are shown: with a whole team to play, the next one can be prepared while the others play. */
  const hand = useMemo(() => atHand(setup, d), [setup, d]);
  /** The class of a player, numbered when another one here has the same. */
  const gearOf = (seat: number) => { const b = builds.get(setup.seats[seat].buildId); return b ? buildName(b, lang) : t("poutchNoGear"); };
  const classOf = (seat: number) => {
    const slug = (i: number) => d.players[i].hero.cls;
    const c = cat.classBySlug.get(slug(seat));
    const same = d.players.map((_, i) => i).filter((i) => (i > 0 || setup.whole) && slug(i) === slug(seat));
    return `${c ? classLabel(c, lang) : ""}${team && (seat || setup.whole) && same.length > 1 ? ` ${same.indexOf(seat) + 1}` : ""}`;
  };
  const playerName = (seat: number) => (seat || (team && setup.whole) ? classOf(seat) : t("poutchYou"));
  const spellNamed = (seat: number, id: number) => d.players[seat].hero.spells.find((s) => s.id === id);
  const nameOf = (u: Unit) => (!u.mate ? playerName(u.seat) : u.mate.creature.double ? (spellNamed(u.seat, u.mate.spell)?.name[en] ?? u.mate.creature.name[en]) : u.mate.creature.name[en]);
  const imgOf = (u: Unit) => (u.mate ? (spellNamed(u.seat, u.mate.spell)?.img ?? "") : (cat.classBySlug.get(d.players[u.seat].hero.cls)?.img ?? ""));
  const isObject = (u: Unit) => !u.hero && !u.spells.length && u.mp <= 0;
  /** The fight as the player knows it: a trap of the other side stays hidden until it goes off, and who hides stands where it was last seen. */
  const seen = useMemo(() => veiled(d, 0), [d]);
  const everyone = unitsOf(seen);
  const lead0 = unitOf(seen, heroId(hand));
  const blood = lead0 && d.players[hand].hero.cls === SACRIER ? lead0 : null;
  const grip = lead0 ? gripIn(seen, lead0) : null;
  const who = mine ? now : heroId(hand);
  const me = unitOf(seen, who);
  const spell = mine && me && sel !== null ? me.spells.find((s) => s.id === sel) : undefined;
  const sound = (x: Parameters<typeof playSound>[0]) => { if (!muted) playSound(x); };
  const show = (f: Omit<Fx, "id">) => { setFx((old) => ({ id: (old?.id ?? 0) + 1, ...f })); sound(soundOf(f)); };
  const write = (lines: (Omit<Extract<Line, { kind: "cast" }>, "n" | "turn" | "side" | "seat"> | Omit<Extract<Line, { kind: "walk" }>, "n" | "turn" | "side" | "seat"> | Omit<Extract<Line, { kind: "gone" | "effect" }>, "n" | "turn" | "side" | "seat">)[], of = d) =>
    setLog((l) => lines.reduce<Line[]>((all, x) => [{ ...x, n: all.length + 1, turn: of.turn, side: sideOf(of.playing), seat: of.playing } as Line, ...all], l));
  const goneOf = (before: Duel, after: Duel) => unitsOf(before).filter((u) => (team || !u.hero) && u.mate?.creature.id !== LANCE && !unitOf(after, u.id)).map((u) => ({ kind: "gone" as const, name: nameOf(u), img: imgOf(u), by: null, note: "" }));
  const spellAny = (id: number) => { const it = id < 0 ? cat.itemById.get(-id) : undefined; return it ? { name: [it.n, it.e], img: itemIcon(it.ic) } : spellKnown(id); };
  const spellKnown = (id: number) => d.players.flatMap((p) => p.hero.spells).find((s) => s.id === id) ?? everyone.flatMap((u) => u.spells).find((s) => s.id === id);
  /** What happened by itself, one line per spell and per fighter. */
  const effectLines = (notes: Note[], of: Duel) => [...new Map(notes.map((n) => [`${n.spell}.${n.id}.${n.by}`, n])).values()].flatMap((first) => {
    const u = unitOf(of, first.id);
    const s = spellAny(first.spell);
    if (!u) return [];
    const same = notes.filter((n) => n.spell === first.spell && n.id === first.id && n.by === first.by);
    const hurt = same.reduce((n, x) => n + (x.kind === "hurt" ? x.n : 0), 0);
    return [{ kind: "effect" as const, name: s?.name[en] ?? "", img: s?.img ?? "", by: null, hurt, to: { name: nameOf(u), img: imgOf(u), side: u.side, n: hurt }, note: [...(hurt > 0 ? [] : [nameOf(u)]), ...same.filter((n) => n.kind !== "hurt").map(noteText)].join(", ") }];
  });
  /** The same, written over the heads, one above the other for fighters side by side. `over`: a cell that already has a number. */
  const floating = (notes: Note[], over: Cell | null = null) => {
    const written = over ? [over, over, over] : [];
    return notes.map((n) => { const row = written.filter((c) => dist(c, n.at) <= 1).length; written.push(n.at); return { at: n.at, text: noteText(n), color: NOTE_COLOR[n.kind], row }; });
  };
  const showNotes = (notes: Note[], from: Cell) => {
    if (!notes.length) return setFx(null);
    const hurt = [...new Set(notes.filter((n) => n.kind === "hurt").map((n) => n.id))];
    setFx((old) => ({ id: (old?.id ?? 0) + 1, from, to: notes[0].at, color: NOTE_COLOR[notes[0].kind], text: null, hit: hurt.length > 0, melee: true, el: null, kind: "bonus", hurt, more: floating(notes) }));
  };
  const pick = (id: number | null) => { setSel(id); setPinned(null); };
  const fresh = () => { pick(null); setFamily("all"); };

  /** Casts for good, dice included, and shows it. */
  const cast = (id: number, s: SimSpell, aim: Cell) => {
    const u = unitOf(d, id)!;
    const { duel, event } = castIn(d, id, s, aim, Math.random);
    const hurt = event.hurt.map((h) => ({ ...h, n: Math.round(h.n), unit: unitOf(d, h.id)! }));
    const main = hurt.find((h) => h.unit.hero) ?? hurt[0];
    const gone = event.notes.filter((n) => n.by !== "spell");
    // Where a trap of the other side lies stays its secret.
    const hidden = !!s.trap && u.side === 1;
    const born = event.born.map((n) => unitOf(duel, n)!);
    const gave = tidy(event.gave)[0];
    const color = main ? (event.el ? EL_COLOR[event.el] : "#a7a196") : event.notes.length && !born.length ? NOTE_COLOR[event.notes[0].kind] : event.laid ? "#b98a4e" : born.length ? "#a86fd0" : gave ? "#16a34a" : "#6b7280";
    const landed = unitOf(duel, id)?.at ?? u.at;
    show({
      from: u.at, to: main?.at ?? (hidden || (event.moved && !born.length) ? landed : event.notes.length && !born.length && !event.laid ? event.notes[0].at : aim), color, hit: !!main, melee: event.melee, el: main ? event.el : null, kind: main ? "hit" : born.length ? "summon" : s.trap ? "trap" : gave || event.notes.length || event.laid ? "bonus" : "hit",
      text: main ? `−${main.n}` : born.length ? nameOf(born[0]) : s.trap ? t("koliTrap") : event.moved || event.notes.length ? null : gave ? buffText(gave) : event.laid ? null : t("koliNoEffect"),
      ...(event.crit && main ? { sub: t("koliCrit") } : {}), hurt: [...hurt.map((h) => h.id), ...event.notes.filter((n) => n.kind === "hurt").map((n) => n.id)], more: [...hurt.filter((h) => h !== main).map((h) => ({ at: h.at, text: `−${h.n}` })), ...floatsOf(event.healed > 0 ? [...event.notes, { id, at: landed, kind: "heal", n: event.healed, spell: s.id, by: "spell" }] : event.notes, main || event.notes.length ? event.gave : [], { note: noteText, buff: buffText, where: (x) => unitOf(duel, x)?.at }, main?.at ?? null)],
    });
    const push = hurt.reduce((n, h) => n + h.push, 0);
    const soak = Math.round(hurt.reduce((n, h) => n + h.soak, 0));
    write([{
      kind: "cast", name: s.name[en], img: s.img, by: u.hero ? null : nameOf(u), ap: event.ap, hurt: hurt.reduce((n, h) => n + h.n, 0), to: hurt.map((h) => ({ name: nameOf(h.unit), img: imgOf(h.unit), side: h.unit.side, n: h.n })), el: event.el, crit: event.crit && hurt.length > 0,
      note: [soak > 0 && t("koliSoaked", { n: soak }), push > 0 && t("poutchCrash", { n: Math.round(push) }), event.healed > 0 && t("koliHealed", { n: event.healed }), born.length > 0 && born[0].mate?.creature.id !== LANCE && t("poutchBorn", { name: nameOf(born[0]), n: born.length }),
        ...tidy(event.gave).filter((g, k, all) => k === all.findIndex((o) => o.n === g.n)).map((g) => `${buffText(g)} (${whenText(g)})`), ...event.notes.filter((n) => n.by === "spell").map((n) => (event.born.includes(n.id) ? noteText(n) : `${noteText(n)} (${nameOf(unitOf(d, n.id) ?? u)})`)), event.laid && t(s.trap ? "poutchTrapLaid" : "koliGlyphLaid"),
        !hurt.length && !born.length && !event.gave.length && event.moved && t("koliMoved")].filter(Boolean).join(", "),
    }, ...effectLines(gone, d), ...goneOf(d, duel)]);
    setD(duel);
    if (duel.over !== null) { setSel(null); setPinned(null); setOpen(null); setTimeout(() => sound(duel.over === 0 ? "bonus" : "turn"), 700); }
    else if (id === who && !unitOf(duel, id)) fresh();
  };
  /** Something stands in the way that nobody saw: it is spotted. */
  const bump = (id: number, c: Cell) => {
    const next = bumped(d, id, c);
    if (!next) return false;
    const found = unitsOf(next).find((u) => u.is.hidden && !same(u.last, unitOf(d, u.id)!.last))!;
    show({ from: unitOf(d, id)!.at, to: found.last, color: NOTE_COLOR.state, text: t("koliBump"), hit: false, melee: false, el: null, kind: "bonus" });
    setD(next);
    setPinned(null);
    return true;
  };
  const goTo = (id: number, c: Cell) => {
    const w = walkIn(d, id, c, Math.random);
    if (!w) { bump(id, c); return null; }
    const u = unitOf(d, id)!;
    const by = u.hero ? null : nameOf(u);
    // Steps in a row make one line.
    const last = log[0];
    const tackled = w.ap > 0 || w.held > 0 ? t("koliTackled", { cost: costText(w.ap, w.held) }) : "";
    if (last?.kind === "walk" && !w.notes.length && !tackled && !last.note && last.turn === d.turn && last.seat === d.playing && last.by === by) setLog([{ ...last, mp: last.mp + w.mp }, ...log.slice(1)]);
    else write([{ kind: "walk", name: "", by, note: tackled, mp: w.mp }, ...effectLines(w.notes, d), ...goneOf(d, w.duel)]);
    showNotes(w.notes, u.at);
    setD(w.duel);
    setPinned(null);
    sound(w.sprung.length ? "trap" : "step");
    if (w.duel.over !== null) { setSel(null); setOpen(null); setTimeout(() => sound(w.duel.over === 0 ? "bonus" : "turn"), 700); }
    else if (id === who && !unitOf(w.duel, id)) fresh();
    return w.to;
  };
  const finish = () => {
    setAuto(null);
    const { duel: next, notes } = stepTurn(d, Math.random);
    write([...effectLines(notes, d), ...goneOf(d, next)], next);
    showNotes(notes, d.players[d.playing].at);
    setD(next);
    fresh();
    setOpen(null);
    setNpc({ plans: 1, queue: null });
    sound("turn");
  };
  /** The next action of the computer. The dice may have changed the fight since it planned it: it then thinks again. */
  const playNext = () => {
    // Whatever goes wrong in one of its actions, its turn ends and the fight goes on.
    try { playAct(); } catch (e) { console.error(e); finish(); }
  };
  const playAct = () => {
    const [act, ...rest] = npc.queue ?? [];
    if (!act) return finish();
    const u = unitOf(d, act.who);
    if (!u) return setNpc({ ...npc, queue: rest });
    const s = "spell" in act ? u.spells.find((x) => x.id === act.spell) : undefined;
    // Stopped on the way, by a trap it did not know of: the rest of its plan no longer holds.
    const went = "walk" in act ? goTo(act.who, act.walk) : null;
    if ("walk" in act && went && !same(went, act.walk)) return setNpc({ plans: npc.plans + 1, queue: npc.plans < PLANS ? null : rest });
    const fine = "walk" in act ? !!went : !!s && refusalIn(d, act.who, s, act.aim) === null;
    if (s && "aim" in act && !fine) bump(act.who, act.aim);
    if (!fine) return setNpc(npc.plans < PLANS ? { ...npc, plans: npc.plans + 1, queue: null } : { ...npc, queue: rest });
    if (s && "aim" in act) cast(act.who, s, act.aim);
    setNpc({ ...npc, queue: rest });
  };

  const findBest = () => {
    pick(null);
    setAdvice({ for: d, acts: null });
    void ask().then((acts) => setAdvice((old) => (old?.for === d ? { for: d, acts } : old)));
  };
  /** The next step of the turn found for the player. Something nobody foresaw came in the way: the rest is left to them. */
  const playMine = () => {
    const [act, ...rest] = auto ?? [];
    const u = act && unitOf(d, act.who);
    const halt = () => { setAuto(null); toast(t("koliBestHalt")); };
    if (!act) return setAuto(null);
    if (!u) return halt();
    if ("walk" in act) { const went = goTo(act.who, act.walk); if (!went || !same(went, act.walk)) return halt(); }
    else { const s = u.spells.find((x) => x.id === act.spell); if (!s || refusalIn(d, act.who, s, act.aim) !== null) return halt(); cast(act.who, s, act.aim); }
    setAuto(rest.length ? rest : null);
  };

  /** Where the chosen spell can go: on the caster, or on the first enemy in reach. */
  const inReach = spell && me ? (homeOnly(spell) ? (limitIn(seen, me, spell) ? null : me.at) : (foesOf(seen, 0).sort((a, b) => Number(b.hero) - Number(a.hero)).find((f) => refusalIn(seen, me.id, spell, f.at) === null)?.at ?? (spell.lance ? [lanceIn(seen, me.seat)?.at, me.at].find((c) => c && refusalIn(seen, me.id, spell, c) === null) : null) ?? null)) : null;
  const allowed = (c: Cell | null) => (spell && me && c && refusalIn(seen, me.id, spell, aimIn(seen, me, spell, c)) === null ? aimIn(seen, me, spell, c) : null);
  // Nothing is foreseen before someone is aimed at, so that no label hides the board. A spell on oneself has only one place to go.
  const shownAim = allowed(pinned) ?? (spell && homeOnly(spell) ? inReach : null);
  const aim = allowed(aimed) ?? shownAim;
  const expected = spell && me && aim ? strikeIn(seen, me, spell, aim) : null;
  /** What it brings beside its own damage, on average: heals, shields, AP and MP, and the traps it sets off. */
  const plan = spell && me && aim && (spell.script || spell.lance || spell.extras.length || expected?.end?.sprung.length || expected?.hits.some((h) => unitOf(seen, h.id)?.side === me.side)) ? joined(castIn(seen, me.id, spell, aim, null).event.notes) : [];
  const newborn = spell?.summon && me && aim ? birthsIn(seen, me, spell, aim) : null;
  const avg = (h: NonNullable<typeof expected>["hits"][number]) => Math.round((h.normal?.avg ?? 0) + h.push);
  const trapped = (id: number) => Math.round(plan.reduce((n, x) => n + (x.id === id && x.kind === "hurt" ? x.n : 0), 0));
  const forecasts = everyone.flatMap((u) => {
    const h = expected?.hits.find((x) => x.id === u.id);
    const n = (h ? avg(h) : 0) + trapped(u.id);
    const shoved = Math.round(h?.push ?? 0);
    const more = plan.filter((x) => x.id === u.id && x.kind !== "hurt").map((x) => (x.odds || Number.isInteger(x.n) ? noteText(x) : `≈ ${noteText(x)}`));
    return n > 0 || more.length ? [{ at: h?.at ?? u.at, text: [n > 0 && (shoved === n ? `≈ ${t("poutchCrash", { n })}` : more.length ? t("koliAbout", { n }) : `≈ ${n}`), shoved > 0 && shoved < n && t("koliOfPush", { n: shoved }), ...more].filter(Boolean).join("\n") }] : [];
  });
  const sum = (expected?.hits.filter((h) => unitOf(seen, h.id)?.side !== me?.side).reduce((n, h) => n + avg(h), 0) ?? 0) + foesOf(seen, 0).reduce((n, u) => n + trapped(u.id), 0);
  /** Where the fighter can walk, and the walk being shown: leaving the side of an enemy costs more. */
  const roads = mine && !spell && me ? roadsOf(seen, me.id) : null;
  const costText = (ap: number, mp: number) => [ap > 0 && noteText({ kind: "ap", n: -ap }), mp > 0 && noteText({ kind: "mp", n: -mp })].filter(Boolean).join(", ");
  const roadTo = (c: Cell | null) => { const r = c && roads?.get(key(c)); return r && r.cells ? r : null; };
  const road = roadTo(aimed) ?? roadTo(pinned);
  if (road && (road.ap || road.n > road.cells)) forecasts.push({ at: road.c, text: costText(road.ap, road.n) });
  /** The turn found, step by step, as long as nothing was played since. */
  const found = useMemo(() => (advice?.for === d && advice.acts ? stepsOf(d, advice.acts) : null), [advice, d]);
  if (found && !spell && !road) for (const c of [...new Map(found.steps.map((x) => [key(x.at), x.at])).values()]) forecasts.push({ at: c, text: found.steps.flatMap((x, i) => (same(x.at, c) ? [i + 1] : [])).join(", ") });
  const heldBack = !!roads && [...roads.values()].some((r) => r.ap || r.n > r.cells);

  const stuck = roads?.size === 1 && !!me && me.mp > 0 && foesOf(seen, 0).some((f) => dist(f.at, me.at) === 1);

  /** The colour of the cells: where the chosen spell goes, or where the fighter can walk. */
  const zones = useMemo(() => {
    const out = new Map<string, Tint>();
    const u = unitOf(seen, who);
    if (!mine || !u) return out;
    const s = u.spells.find((x) => x.id === sel);
    if (!s) {
      for (const [k, r] of roadsOf(seen, who)) if (r.cells) out.set(k, r.ap || r.n > r.cells ? "held" : "walk");
      return out;
    }
    for (const c of d.field.cells) {
      if (homeOnly(s)) { if (same(aimIn(seen, u, s, c), c)) out.set(key(c), "range"); continue; }
      const r = reachIn(seen, u, s, c);
      if (r === "ok" || r === "sight") out.set(key(c), r === "ok" ? "range" : "blocked");
    }
    return out;
  }, [d, seen, who, sel, mine]);
  const tint = (c: Cell): Tint | null => {
    if (d.walls.has(key(c))) return null;
    if (spell && me && aim && ((spell.lance?.eclipse ? dist(aim, c) <= 2 : spell.lance?.line ? homeHits(spell, spell.hits, me.at, aim, lanceIn(seen, me.seat)?.at ?? null, c).length > 0 : spell.hits.some((h) => inZone(h.shape, h.p1, h.p2, me.at, aim, c))) || spell.extras.some((e) => e.to & 62 && e.zone.shape !== 65 && inZone(e.zone.shape, e.zone.p1, e.zone.p2, me.at, aim, c)))) return "zone";
    return zones.get(key(c)) ?? null;
  };
  /** The chosen spell, for good. The next one is aimed again from the start. */
  const fire = (to: Cell) => {
    if (!mine || !me || !spell) return;
    setPinned(null);
    if (refusalIn(d, me.id, spell, to) && bump(me.id, to)) return;
    cast(me.id, spell, to);
  };
  const tap = (c: Cell, touch: boolean) => {
    if (!mine || !me) return;
    if (auto) return setAuto(null);
    if (spell) {
      const to = aimIn(seen, me, spell, c);
      const why = refusalIn(seen, me.id, spell, to);
      if (why) return show({ from: me.at, to, color: "#b45309", text: t(`poutchWhy_${why}`), hit: false, melee: false, el: null, kind: "hit", refused: true });
      // A finger covers the cell it chooses: the first tap shows what the spell would do there, the second casts it.
      if (touch && !(shownAim && same(shownAim, to))) return setPinned(to);
      return fire(to);
    }
    const there = unitAt(seen, c);
    // The sheet of a fighter opens from its portrait alone.
    if (there) return;
    // With a finger, a walk that costs more than its cells is shown first, and done at the second tap.
    const r = roadTo(c);
    if (touch && r && (r.ap || r.n > r.cells) && !(pinned && same(pinned, c))) return setPinned(c);
    goTo(me.id, c);
  };
  /** What lies on the ground: the traps of the player, the glyphs of both, and what is being aimed. */
  const cellsOf = (on: (c: Cell) => boolean) => d.field.cells.filter((c) => !d.walls.has(key(c)) && on(c));
  const ground: TrapMark[] = [
    ...groundMarks(d, (id) => spellAny(id)?.name[en] ?? "", (n, out) => (out ? t("poutchGate", { n, out }) : t("poutchGateShut", { n }))),
    ...d.grounds.map((g) => ({ n: g.n, at: g.at, cells: cellsOf((c) => onGround(g, c)), color: glyphColor(g, d.players[g.seat].hero.sheet.atk), label: spellAny(g.spell)?.name[en] ?? "", glyph: sideOf(g.seat) ? "foe" as const : "me" as const })),
    ...(spell && aim ? spell.glyphs.slice(0, 1).map((g) => ({ n: 0, at: aim, cells: cellsOf((c) => onGround({ at: aim, zone: g.zone }, c)), color: glyphColor(g, me!.atk), label: spell.name[en], glyph: "me" as const })) : []),
    ...seen.traps.map((l, i) => ({ n: i + 1, at: l.at, cells: cellsOf((c) => covers(l, c)), color: trapColor(l.kind, d.players[l.seat].hero.sheet.atk), label: spellAny(l.spell)?.name[en] ?? "", art: trapArtOf(l.spell), icon: spellAny(l.spell)?.img })),
    ...(spell?.trap && aim ? [{ n: 0, at: aim, cells: cellsOf((c) => covers({ at: aim, kind: spell.trap! }, c)), color: trapColor(spell.trap, me!.atk), label: spell.name[en], art: trapArtOf(spell.id), icon: spell.img }] : []),
  ];

  /** The spells of its class that the fight cannot play yet: shown last, and told so. */
  const unplayed = useMemo(() => { const hero = d.players[hand].hero; return takenBy(spellsOf(cat.classBySlug.get(hero.cls)?.i ?? 0), builds.get(setup.seats[hand].buildId) ?? null, hero.cls, hero.sheet).filter((s) => !usable(s)); }, [cat, d.players, builds, setup, hand]);
  const own = me?.spells ?? [];
  const setupHero = d.players[hand].hero;
  const holdOf = (s: SimSpell) => ({ why: me ? limitIn(seen, me, s) : null, left: me && usable(s) ? waitOf(s, d.turn, me.casts) : 0, short: me ? Math.max(0, costIn(seen, me, s) - me.ap) : 0 });
  const nowOf = (s: SimSpell) => ({ cost: me ? costIn(seen, me, s) : s.ap, max: me ? maxRange(seen, me, s) : s.range.max, self: homeOnly(s) && !s.range.max, atk: me?.atk ?? d.players[hand].hero.sheet.atk, crit: me?.crit ?? 0, base: total(d.active.filter((a) => a.who === me?.id), "base", s.id), can: usable(s), ...holdOf(s) });
  /** A spell of the Sacrieur as its pain makes it. */
  const heldNow = (s: SimSpell) => (blood && me && usable(s) ? heldIn(seen, me, s) : s);
  const trapCells = (s: SimSpell) => (s.trap ? d.field.cells.filter((c) => covers({ at: d.field.cells[Math.floor(d.field.cells.length / 2)], kind: s.trap! }, c)).length : 0);
  const tips = useTip();
  const told = tips.tip && [...own, ...unplayed].find((s) => s.id === tips.tip!.id);
  const weapon = own.find((s) => s.weapon) ?? null;
  const myGear = builds.get(setup.seats[hand].buildId);
  const myDeck = myGear?.cls === d.players[hand].hero.cls ? myGear.deck : undefined;
  /** The most useful spells first, for the gear it came with: the order does not change during a fight. */
  const useful = useMemo(() => { const { cls, sheet, spells } = setupHero; return worthIn(cat.classBySlug.get(cls)?.i ?? 0, sheet, spells, team ? "team" : "solo"); }, [cat, setupHero, team]);
  const shown = own.filter((s) => !s.weapon && (family === "all" || duelFamiliesOf(s).includes(family))).sort(inBar(me?.hero ? myDeck : undefined, me?.hero ? useful : undefined)).concat(me?.hero && family === "all" ? unplayed : []);
  // Only the kinds of spells this fighter has.
  const has = new Set(own.flatMap(duelFamiliesOf));
  const tabs: Tab[] = ["all", ...(["hit", "bonus", "guard", "move", "trap", "summon"] as const).filter((f) => has.has(f))];
  const facing = seen.players[across(seen, 0)].at;
  const why = spell && me && !aim && !inReach ? (limitIn(seen, me, spell) ?? (foesOf(seen, 0).length && !spell.summon && !spell.trap && !spell.glyphs.length && !spell.extras.some((e) => e.to & 14) && !spell.moves.length && !spell.gifts.length ? refusalIn(seen, me.id, spell, facing) : null)) : null;
  const help = !spell && pinned && road ? t("koliHelpTackleConfirm", { cost: costText(road.ap, road.n).replaceAll("−", "") }) : !spell && stuck ? t("koliHelpStuck") : !spell && heldBack ? t("koliHelpTackle") : !spell ? t(me?.hero ? "poutchHelpWalk" : "poutchHelpAlly") : pinned && !homeOnly(spell) ? t("koliHelpConfirm") : me && spell.lance && onLanceOnly(spell, gripIn(seen, me)) ? t("poutchHelpLance") : spell.lance && !spell.hits.length && deedsOf(spell).includes("lays") ? t("poutchHelpLay") : spell.trap ? t("poutchHelpTrap") : spell.glyphs.length ? t("koliHelpGlyph") : spell.status === "summon" ? t(spell.summon!.rows[0].over.length ? "poutchHelpTree" : "poutchHelpSummon") : spell.status === "gift" ? t("poutchHelpGift") : homeOnly(spell) ? t(friendsOf(d, 0).length > 1 && spell.range.max > 0 ? "poutchHelpSelfOrAlly" : "poutchHelpSelf") : t("koliHelpCast");
  const turnOf = d.over !== null ? t("koliOver") : mine ? (d.acting !== undefined ? t("koliYourTurnAs", { name: nameOf(unitOf(d, now)!) }) : team && setup.whole ? t("koliYourTurnAs", { name: classOf(d.playing) }) : t("koliYourTurn")) : d.acting !== undefined && unitOf(d, now) ? t("koliTurnName", { name: nameOf(unitOf(d, now)!) }) : team ? t("koliTurnName", { name: classOf(d.playing) }) : npc.queue ? t("koliFoeTurn") : t("koliThinking");
  const theirs = sideOf(d.playing) === 1;
  const toggle = (k: NonNullable<typeof open>) => setOpen(open === k ? null : k);
  const again = () => onFight(setup);
  /** The spells of a fight are those it began with, as in the game. */
  const toChange = () => toast(t("koliSpellsBefore"), { label: t("koliChooseShort"), run: () => setLobby(true) });

  /** The players of a side, large enough for a finger: with a spell chosen, a portrait stands for the cell of its fighter; else it opens its sheet. */
  const shortOf = (text: string) => /^[^\d]*\d+(?:[\s.,]\d{3})*/.exec(text)?.[0];
  /** The round, as in the game: each player, then its summons that have a turn. */
  const round = d.order.filter((seat) => !d.out.includes(seat)).flatMap((seat) => [heroId(seat), ...turnsOf(seen, seat).map((u) => u.id)]);
  const rankOf = (id: number) => round.indexOf(id) + 1;
  const summoned = round.filter((id) => id > 0).map((id): TurnFace => {
    const u = unitOf(seen, id)!;
    const told = spell && forecasts.find((f) => same(f.at, u.at))?.text;
    const reach = !!spell && allowed(u.at) !== null;
    const on = !!spell && !!aim && same(aim, u.at);
    return { id, rank: rankOf(id), img: imgOf(u), hp: u.hp, max: u.max, side: u.side, playing: id === now && d.over === null, reach, aimed: on, dim: !!spell && !reach && !on, ...(told ? { told: shortOf(told) } : {}),
      label: `${nameOf(u)}, ${t("koliSummonOf", { name: playerName(u.seat) })}, ${num(u.hp)} / ${num(u.max)} ${t("poutchHp")}${told ? `, ${told}` : ""}, ${t("koliOrder", { n: rankOf(id) })}` };
  });
  const lives = (side: 0 | 1) => (
    <span className={cn("flex min-w-0 flex-1 gap-1 sm:gap-1.5", side ? "flex-row-reverse" : "lg:justify-end", side && "lg:justify-end")}>
      {d.players.map((x, seat) => {
        if (sideOf(seat) !== side) return null;
        const u = unitOf(seen, heroId(seat));
        const told = spell && u && forecasts.find((f) => same(f.at, u.at));
        // The portrait has room for the number alone, the board says the rest.
        const short = told && shortOf(told.text);
        const reach = !!spell && !!u && allowed(u.at) !== null;
        const on = !!spell && !!u && !!aim && same(aim, u.at);
        const color = side ? "danger" : seat === hand ? "info" : "mate";
        return (
          <button key={seat} type="button" disabled={!u} aria-pressed={spell ? on : undefined}
            aria-label={`${playerName(seat)}, ${num(Math.max(0, x.hp))} / ${num(x.max)} ${t("poutchHp")}${u?.shield ? `, ${num(u.shield)} ${t("koliShieldWord")}` : ""}${told ? `, ${told.text}` : ""}, ${t("koliOrder", { n: rankOf(heroId(seat)) })}`}
            onPointerEnter={(e) => { if (e.pointerType === "mouse" && u) { if (spell) setAimed(u.at); } }} onPointerLeave={() => setAimed(null)}
            onClick={(e) => { if (!u) return; if (spell) return tap(u.at, (e.nativeEvent as unknown as { pointerType?: string }).pointerType !== "mouse"); setFirst(heroId(seat)); setOpen("fighters"); }}
            className={cn("relative flex h-16 min-w-0 max-w-24 flex-1 flex-col items-center justify-end overflow-hidden rounded-xl border-2 bg-[#160d12] pb-1 hover:border-white/60 lg:h-[5.25rem] fight-face", { danger: "border-danger", info: "border-info", mate: "border-[#22b8cf]" }[color], now === heroId(seat) && d.over === null && "border-[#ffd98a] ring-1 ring-[#ffd98a]", reach && "border-[#7db4ff] ring-2 ring-info", on && "border-[#ff9d2e] ring-2 ring-[#ff9d2e]", spell && !reach && !on && "brightness-50", x.hp <= 0 && "opacity-40 grayscale")}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={cat.classBySlug.get(x.hero.cls)?.img} alt="" width={64} height={64} className="fight-look absolute top-0.5 size-9 object-contain lg:size-14" />
            {u && <span aria-hidden className="absolute top-0.5 left-0.5 grid size-4 place-items-center rounded-full bg-black/80 text-xs leading-none font-bold text-white ring-1 ring-white/40">{rankOf(u.id)}</span>}
            {short && <span className={cn("absolute inset-x-0.5 top-4 rounded-md bg-[#160d12]/95 text-center text-[13px] leading-5 font-extrabold whitespace-nowrap lg:top-7 lg:text-base", short.startsWith("+") ? "text-[#7be3a0]" : "text-[#ffb14a]")}>{short}</span>}
            <span className="relative text-xs leading-4 font-bold tabular-nums [text-shadow:0_1px_2px_#000]">{num(Math.max(0, x.hp))}</span>
            {(u?.shield ?? 0) > 0 && <span className="mb-0.5 block h-1 w-[calc(100%-0.5rem)] overflow-hidden rounded-full bg-white/20"><span className="block h-full rounded-full bg-[#35d3cb] transition-[width] duration-500" style={{ width: `${Math.min(1, u!.shield / x.max) * 100}%` }} /></span>}
            <span className="block h-1.5 w-[calc(100%-0.5rem)] overflow-hidden rounded-full bg-white/20"><span className={cn("block h-full rounded-full transition-[width] delay-200 duration-500", side ? "bg-danger" : seat === hand ? "bg-info" : "bg-[#22b8cf]")} style={{ width: `${Math.max(0, x.hp / x.max) * 100}%` }} /></span>
          </button>
        );
      })}
    </span>
  );
  /** The states of each, for the board, and those who hide. */
  const states = new Map(everyone.map((u) => [u.id, badgesOf(d, u)] as const));
  const ghosts = new Set(everyone.filter((u) => u.is.hidden).map((u) => u.id));
  const dealt = (side: 0 | 1) => log.reduce((n, l) => n + (l.kind === "cast" ? (l.side === side ? l.hurt : 0) : l.kind === "effect" && l.to.side !== side ? l.hurt : 0), 0);
  const journal = <FightJournal log={log} nameOf={playerName} />;
  /** What a fighter is worth now. Who does not play has all its AP and MP, less what was taken from it. */
  const sheetOf = (u: Unit) => {
    const active = d.active.filter((a) => a.who === u.id);
    const { sheet } = d.players[u.seat].hero;
    const points = u.hero && d.playing !== u.seat ? { ap: Math.max(0, sheet.ap + total(active, "ap")), mp: Math.max(0, sheet.mp + total(active, "mp")) } : { ap: u.ap, mp: u.mp };
    const name = !u.hero ? nameOf(u) : u.seat ? `${classOf(u.seat)}${team && !u.side ? ` (${t("koliMate")})` : ""}` : `${t("poutchYou")} (${classOf(0)})`;
    const dofus = u.hero ? (["d1", "d2", "d3", "d4", "d5", "d6"] as const).flatMap((k) => { const id = builds.get(setup.seats[u.seat].buildId)?.slots[k]; const it = id == null ? undefined : cat.itemById.get(id as number); return it ? [{ name: [it.n, it.e][en], img: itemIcon(it.ic) }] : []; }) : [];
    return <FighterSheet dofus={dofus} unit={u} sheet={u.hero ? sheet : null} active={active} points={points} room={u.hero ? Math.max(0, roomOf(d, u.seat)) : null} name={name} gear={u.hero ? gearOf(u.seat) : t("koliSummonOf", { name: playerName(u.seat) })} img={imgOf(u)} />;
  };
  const summonCard = (id: number) => {
    const u = unitOf(seen, id);
    return <section className={cn("rounded-xl border p-3", u?.side ? "border-danger/60" : "border-[#c79be8]/60")}>{u ? sheetOf(u) : <p>{t("koliSummonGone")}</p>}</section>;
  };
  const fighterCard = (seat: number) => {
    const side = sideOf(seat);
    const u = unitOf(d, heroId(seat));
    return (
      <section key={seat} aria-label={playerName(seat)} className={cn("space-y-2 rounded-xl border p-3", side ? "border-danger/60" : seat ? "border-[#22b8cf]/60" : "border-info/60", !u && "opacity-60")}>
        {u ? sheetOf(u) : <h3 className="leading-tight font-bold">{playerName(seat)}, {t("koliDown")}</h3>}
        {everyone.filter((m) => m.seat === seat && !m.hero).map((m) => (
          <button key={m.id} type="button" onClick={() => setFirst(m.id)} className="flex min-h-11 w-full items-center gap-2 rounded-lg border border-white/15 px-2 text-left text-sm hover:border-white/50">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={imgOf(m)} alt="" width={28} height={28} className="size-7 rounded-full object-cover" /><span className="min-w-0 flex-1 truncate">{m.id}. {nameOf(m)}</span><StatText k="vit">{num(m.hp)} / {num(m.max)}</StatText>
          </button>
        ))}
      </section>
    );
  };
  const TITLES = { best: t("poutchBest"), journal: t("poutchJournal"), fighters: t("koliFighters"), spell: t("poutchSpellDetail") };
  const looks = setup.seats.map((f) => { const b = builds.get(f.buildId) ?? null; return { cls: f.cls, sex: f.sex ?? (b as Build | null)?.sex ?? ("m" as const), icons: iconsOf(b, cat) }; });
  const share = (seat: number) => Math.max(0, d.players[seat].hp / d.players[seat].max);
  const shieldOf = (seat: number) => (unitOf(d, heroId(seat))?.shield ?? 0) / d.players[seat].max;
  const left = d.players.reduce((n, p, i) => n + (sideOf(i) ? Math.max(0, p.hp) : 0), 0);
  const casts = log.filter((l): l is Extract<Line, { kind: "cast" }> => l.kind === "cast" && plays(setup, l.seat));
  const top = casts.reduce<(typeof casts)[number] | null>((a, b) => (b.hurt > (a?.hurt ?? 0) ? b : a), null);

  return (
    <FullPage label={t(`koliMode_${setup.seats.length / 2 as 1 | 2 | 3}`)}>
      <PoutchBoard field={d.field} insets={{ top: topH, bottom: dockH }} me={d.players[0].at} dummy={seen.players[1].at} walls={d.walls} tint={tint} onCell={tap} aim={spell ? allowed(aimed) ?? allowed(pinned) : mine ? (road?.c ?? null) : null} carried={false} lifted={new Set(everyone.filter((u) => u.on !== null).map((u) => u.id))}
        who={d.over !== null ? 0 : now} onAlly={(n) => { const u = unitOf(seen, n); return !!u && !!spell && zones.get(key(u.at)) === "range"; }}
        onDummy={!!spell && zones.get(key(seen.players[1].at)) === "range"}
        allies={everyone.filter((u) => u.id > 0 || u.seat > 1).map((u) => ({ ...(u.hero ? { hero: looks[u.seat] } : {}), n: u.id, rank: rankOf(u.id), at: u.at, img: imgOf(u), art: u.mate && creatureArt(u.mate.creature.id), label: nameOf(u), object: isObject(u), lance: u.mate?.creature.id === LANCE, glow: glowOf(seen, u), ...(u.mate && !u.hero ? { draw: u.mate.creature.id, leaf: u.mate.creature.rank >= 2 || u.mate.born < d.turn } : {}), foe: u.side === 1, life: u.hp / u.max, shield: u.shield / u.max }))}
        land={expected?.end || newborn ? { others: [...(expected?.end?.allies.filter((b) => !same(unitOf(seen, b.n)?.at ?? b.at, b.at)).map((b) => b.at) ?? []), ...(newborn && typeof newborn !== "string" ? newborn.put : []), ...(expected?.end && me && me.id !== 0 && !same(expected.end.me, me.at) ? [expected.end.me] : [])], me: expected?.end && me?.id === 0 && !same(expected.end.me, me.at) ? expected.end.me : null, dummy: expected?.end && !same(expected.end.dummy, facing) ? expected.end.dummy : null } : null}
        states={states} ghosts={ghosts} traps={ground} forecasts={forecasts} bodies faces={{ me: cat.classBySlug.get(d.players[0].hero.cls)?.img, dummy: cat.classBySlug.get(d.players[1].hero.cls)?.img }} onAim={(c) => setAimed((old) => (c && old && same(c, old) ? old : c))}
        {...looks[0]} sex={(builds.get(setup.seats[0].buildId) as Build | undefined)?.sex ?? setup.seats[0].sex ?? "m"} rival={{ ...looks[1], label: classOf(1) }}
        wide={team && !mine} life={{ me: share(0), dummy: share(1) }} shields={{ me: shieldOf(0), dummy: shieldOf(1) }} fx={fx} labels={{ board: t("poutchGrid"), me: t("poutchYou"), whole: t("poutchWholeMap"), close: t("poutchZoom"), tokens: t("poutchTokens"), figures: t("poutchFigures") }} />
      {!mine && d.over === null && !lobby && (npc.queue ? <After key={`${d.turn}.${now}.${npc.plans}.${npc.queue.length}`} ms={fast ? FAST_STEP : team ? TEAM_STEP : STEP} onDone={playNext} /> : <Thinking key={`${d.turn}.${now}.${npc.plans}`} ask={ask} least={fast ? 100 : 500} onActs={(queue) => setNpc({ ...npc, queue })} />)}

      {mine && auto && d.over === null && !lobby && <After key={`a${auto.length}`} ms={fast ? FAST_STEP : TEAM_STEP} onDone={playMine} />}

      <div ref={topRef} className="pointer-events-none absolute inset-x-0 top-0 z-10">
      <header className="fight-top flex flex-wrap items-start gap-2 [&>*]:pointer-events-auto">
        <LeaveFight />
        <div role="group" aria-label={`${t("koliFighters")}, ${t("poutchRound", { n: d.turn })}`} className={cn("fight-life fight-duel flex min-w-0 flex-1 items-center justify-center gap-1.5 lg:gap-3", setup.seats.length > 4 && "fight-trio")}>
          {lives(0)}
          <span aria-hidden className={cn(GLASS, "shrink-0 px-1.5 py-1 text-center leading-none lg:px-3 lg:py-2")}><span className="block text-xs text-muted-foreground">{t("poutchTurnWord")}</span><b className="text-lg leading-none tabular-nums">{d.turn}</b></span>
          {lives(1)}
        </div>
        <button type="button" onClick={() => setLobby(true)} aria-label={`${t("koliChoose")} : ${t(`koliMode_${setup.seats.length / 2 as 1 | 2 | 3}`)}`} title={t("koliChoose")} className={cn(ICON_BUTTON, "fight-mode flex w-auto items-center gap-1 px-2 lg:gap-2 lg:px-3")}><Swords className="size-5 max-sm:hidden" aria-hidden /><span className="text-sm font-bold">{setup.seats.length / 2}v{setup.seats.length / 2}</span><ChevronDown className="size-4 shrink-0" aria-hidden /></button>
        <p role="status" className={cn(GLASS, "fight-gear flex h-11 min-w-0 items-center justify-center px-2 text-center text-sm leading-tight font-bold", mine ? "text-info-text" : d.over === null && (theirs ? "text-[#ff9d8d]" : "text-[#7fdcea]"))}>{turnOf}</p>
        <button type="button" onClick={() => toggle("journal")} aria-expanded={open === "journal"} aria-label={TITLES.journal} title={TITLES.journal} className={cn(ICON_BUTTON, "xl:hidden")}><ScrollText className="size-5" aria-hidden /></button>
        <button type="button" onClick={() => { setMute(!muted); setMuted(!muted); if (muted) playSound("bonus"); }} aria-pressed={!muted} aria-label={t("poutchSound")} title={t(muted ? "poutchSoundOff" : "poutchSoundOn")} className={cn(ICON_BUTTON, "aria-pressed:border-white/15")}>{muted ? <VolumeX className="size-5" aria-hidden /> : <Volume2 className="size-5" aria-hidden />}</button>
        <FullScreenButton labels={{ on: t("poutchFullOn"), off: t("poutchFullOff") }} className="max-sm:hidden" />
      </header>
      {summoned.length > 0 && <TurnStrip label={t("koliSummons")} faces={summoned} onAim={(id) => { const u = id !== null && spell ? unitOf(seen, id) : null; setAimed(u ? u.at : null); }} onPick={(id, touch) => { const u = unitOf(seen, id); if (!u) return; if (spell) return tap(u.at, touch); setFirst(id); setOpen("fighters"); }} />}
      </div>

      <section aria-label={t("poutchJournal")} className={cn(GLASS, "absolute bottom-3 left-3 z-10 flex max-h-[46dvh] min-h-0 w-[19rem] flex-col bg-[#160d12] p-3 pr-2 max-xl:hidden")}>
        <h2 className="mb-1 flex items-center gap-2 text-sm font-bold"><ScrollText className="size-4" aria-hidden />{t("poutchJournal")}</h2>
        {journal}
      </section>

      <div ref={dockRef} className="fight-dock absolute inset-x-0 bottom-0 z-10">
        <div className="fight-info flex min-h-11 min-w-0 items-center gap-2">
          {spell && me ? (
            <>
              <button type="button" onClick={() => toggle("spell")} aria-expanded={open === "spell"} aria-label={`${t("poutchSpellDetail")} : ${spell.name[en]}`} className="flex min-h-11 min-w-0 flex-1 items-center gap-2 text-left leading-tight">
                <Info className="size-5 shrink-0 text-info-text" aria-hidden />
                <span className="min-w-0 flex-1"><b className="block truncate text-sm leading-4">{spell.name[en]}</b><span className={cn("line-clamp-2 text-xs leading-[14px]", why ? "text-mustard-text" : "text-muted-foreground")} aria-live="polite">{why ? t(`poutchWhy_${why}`) : help}</span></span>
              </button>
              {sum > 0 && <b className="shrink-0 text-lg whitespace-nowrap text-[#ffb14a] tabular-nums">≈ {num(sum)}</b>}
              {shownAim && <button type="button" onClick={() => fire(shownAim)} className="btn-press h-11 shrink-0 bg-brand px-4 text-sm font-bold text-on-brand">{t("koliCast")}</button>}
            </>
          ) : <p className="min-w-0 flex-1 text-[13px] leading-tight text-muted-foreground">{!log.length ? team && d.order[0] ? t("koliTeamFirst", { name: playerName(d.order[0]) }) : t(d.order[0] ? "koliFirstFoe" : "koliFirstYou") : mine ? help : d.over !== null ? t("koliOverHelp") : !setup.whole && d.out.includes(0) ? t("koliYouDown") : t(team ? "koliTeamHelp" : "koliFoeHelp")}</p>}
        </div>
        {/* While the others play, the spells can still be read. */}
        <section aria-label={t("poutchSpells")} className={cn("fight-bar min-w-0 space-y-1.5 transition-opacity", !mine && "opacity-60")}>
          {grip && <LanceState grip={grip} />}
          {blood && <PainState level={blood.pain} hp={blood.hp} max={blood.max} />}
          <div className={cn("items-center gap-1 max-lg:flex-wrap lg:flex", (!filters || !me) && "hidden", !me && "lg:hidden")}>
            <FamilyTabs className="min-w-0 max-lg:w-full" tabs={tabs} value={family} onChange={setFamily} ground />
          </div>
          <div className="flex gap-1.5">
            <div className="flex min-w-12 shrink-0 flex-col gap-1.5">
              {me?.hero && <WeaponButton weapon={weapon} on={!!weapon && sel === weapon.id} hold={weapon ? holdOf(weapon) : { why: null, left: 0 }} bind={tips.bind} onPick={() => mine && weapon && pick(sel === weapon.id ? null : weapon.id)} />}
              <button type="button" onClick={() => setFilters(!filters)} aria-expanded={filters} aria-label={t("poutchFamily")} title={t("poutchFamily")} className="grid h-11 w-11 shrink-0 place-items-center rounded-lg border border-white/20 aria-expanded:border-info lg:hidden"><ListFilter className={cn("size-5", family !== "all" && "text-info-text")} aria-hidden /></button>
              {me?.hero && <MySpells onClick={toChange} />}
            </div>
            {!shown.length && d.over === null && <p className="self-center py-3 text-sm text-muted-foreground">{t("poutchNoneHere")}</p>}
            {me && <SpellList spells={shown} sel={sel} onPick={(s, el) => (usable(s) ? mine && pick(sel === s.id ? null : s.id) : tips.open(el, s.id, true))} holdOf={holdOf} bind={tips.bind} costOf={(s) => costIn(d, me, s)} can={usable} families={duelFamiliesOf} onChange={me.hero ? toChange : undefined} />}
          </div>
        </section>
        <div className="fight-points flex gap-1.5">
          <span className="flex h-11 min-w-0 flex-1 items-center justify-center gap-1 overflow-hidden rounded-lg bg-[#17305c] px-2 text-lg font-extrabold text-white tabular-nums"><StatIcon k="ap" />{Math.floor(me?.ap ?? 0)}<small className="text-xs">{t("stat.ap")}</small></span>
          <span className="flex h-11 min-w-0 flex-1 items-center justify-center gap-1 overflow-hidden rounded-lg bg-[#174b30] px-2 text-lg font-extrabold text-white tabular-nums"><StatIcon k="mp" />{Math.floor(me?.mp ?? 0)}<small className="text-xs">{t("stat.mp")}</small></span>
        </div>
        <div className="fight-turn flex min-w-0 flex-wrap items-center gap-1.5">
          {d.over === null && mine && <button type="button" onClick={() => { toggle("best"); if (open !== "best" && advice?.for !== d) findBest(); }} disabled={!!auto} aria-expanded={open === "best"} aria-label={TITLES.best} title={TITLES.best} className={cn(ICON_BUTTON, "fight-best gap-2 px-2 text-[13px] leading-tight font-bold disabled:opacity-40")}><Zap className="size-5" aria-hidden /><span className="fight-word">{TITLES.best}</span></button>}
          {d.over === null && !mine ? <button type="button" onClick={hurry} aria-pressed={fast} className="fight-end flex h-11 min-w-0 flex-1 items-center justify-center gap-2 rounded-lg border border-info/60 bg-info/15 px-2 text-sm leading-tight font-bold text-info-text aria-pressed:bg-info/40 aria-pressed:text-white lg:h-14 lg:basis-full lg:text-base"><FastForward className="size-5 shrink-0" aria-hidden />{t("koliFast")}</button>
            : d.over === null ? <button type="button" onClick={finish} className="fight-end btn-press h-11 min-w-0 flex-1 bg-brand px-2 text-sm leading-tight font-bold text-on-brand disabled:opacity-40 lg:h-14 lg:basis-full lg:text-lg">{t("poutchEndTurn")}</button>
            : <button type="button" onClick={again} className="fight-end btn-press flex h-11 min-w-0 flex-1 items-center justify-center gap-2 bg-brand px-2 text-sm font-bold text-on-brand lg:h-14 lg:basis-full lg:text-lg"><RotateCcw className="size-5" aria-hidden />{t("koliAgain")}</button>}
        </div>
      </div>

      {tips.tip && told && <TipCard key={tips.tip.id} tip={tips.tip} label={told.name[en]} onClose={tips.close}><SpellCard spell={heldNow(told)} now={nowOf(told)} cells={trapCells(told)} short={!tips.tip.touch} /></TipCard>}
      {open && (
        <Panel key={open} title={TITLES[open]} close={t("close")} onClose={() => setOpen(null)}>
          {open === "journal" && <><div className="flex max-h-[calc(86dvh-9rem)] flex-col">{journal}</div><AnkamaCredit /></>}
          {open === "fighters" && <>{first !== null && first > 0 ? summonCard(first) : d.players.map((_, i) => i).filter((i) => first === null || heroId(i) === first).sort((a, b) => sideOf(a) - sideOf(b) || a - b).map(fighterCard)}{first !== null && <button type="button" onClick={() => setFirst(null)} className="flex min-h-11 w-full items-center justify-center rounded-lg border border-white/20 text-sm font-semibold hover:border-white/50">{t("koliAllFighters")}</button>}<p className="rounded-lg bg-mustard/15 px-3 py-2 text-xs">{t("koliNotPlayed")}</p><p className="text-xs text-muted-foreground">{t("poutchProvisionalNote")}</p></>}
          {open === "best" && <BestTurn found={found} busy={advice?.for === d && !advice.acts} mine={mine} nameOf={(id) => { const u = unitOf(seen, id); return u ? nameOf(u) : ""; }} onPlay={() => { setOpen(null); setAuto(advice?.acts ?? null); }} onSee={() => setOpen(null)} />}
          {open === "spell" && spell && me && (
            <>
              <SpellCard spell={heldNow(spell)} now={nowOf(spell)} cells={trapCells(spell)} />
            </>
          )}
        </Panel>
      )}

      {d.over !== null && !seenEnd && !lobby && (
        <div className="absolute inset-0 z-30 grid place-items-center overflow-y-auto bg-black/55 p-3">
          <div role="dialog" aria-label={t(d.over === 0 ? "koliWon" : "koliLost")} className="w-full max-w-md space-y-4 rounded-2xl border border-white/20 bg-[#160d12] p-4 text-center shadow-2xl sm:p-6">
            <Trophy className={cn("mx-auto size-12", d.over === 0 ? "text-[#ffd98a]" : "text-muted-foreground")} aria-hidden />
            <div><h2 className="text-2xl font-bold">{t(d.over === 0 ? "koliWon" : "koliLost")}</h2><p className="text-sm text-muted-foreground">{d.over === 0 ? t(team ? "koliTeamWonText" : "koliWonText", { name: classOf(1), n: d.turn }) : t(team ? "koliTeamLostText" : "koliLostText", { name: classOf(1), hp: num(left) })}</p></div>
            <dl className="grid grid-cols-2 gap-2 text-sm">
              {[[t(team ? "koliTeamDealt" : "koliDealt"), num(dealt(0))], [t(team ? "koliTeamTaken" : "koliTaken"), num(dealt(1))], [t("koliPerTurn"), num((team ? casts.reduce((n, l) => n + l.hurt, 0) : dealt(0)) / Math.max(1, new Set(log.filter((l) => plays(setup, l.seat)).map((l) => `${l.turn}.${l.seat}`)).size))], [t("koliBest"), top ? `${num(top.hurt)}` : "0"]].map(([k, v], i) => <div key={k} className="rounded-lg bg-muted/60 p-2"><dt className="text-xs text-muted-foreground">{k}</dt><dd className="text-lg leading-tight font-bold tabular-nums">{v}</dd>{i === 3 && top && <dd className="truncate text-xs text-muted-foreground">{top.name}</dd>}</div>)}
            </dl>
            <div className="grid gap-2">
              <button type="button" onClick={again} autoFocus className="btn-press flex h-12 items-center justify-center gap-2 bg-brand font-bold text-on-brand"><RotateCcw className="size-5" aria-hidden />{t("koliAgain")}</button>
              <div className="grid grid-cols-2 gap-2 text-sm font-semibold">
                <button type="button" onClick={() => onFight(redrawn(setup, FOES, cat.classes.map((c) => c.s), builds.get(setup.seats[0].buildId)?.level ?? 200, Math.random))} className="flex min-h-11 items-center justify-center gap-2 rounded-lg border border-white/25 px-2 hover:border-white/50"><Dices className="size-5 shrink-0" aria-hidden />{t(team ? "koliOthers" : "koliOther")}</button>
                <button type="button" onClick={() => setLobby(true)} className="min-h-11 rounded-lg border border-white/25 px-2 hover:border-white/50">{t("koliSettings")}</button>
              </div>
              <button type="button" onClick={() => setSeenEnd(true)} className="min-h-11 text-sm underline underline-offset-2">{t("koliSeeBoard")}</button>
            </div>
          </div>
        </div>
      )}
      {lobby && <FightLobby mode="koli" first={setup} cat={cat} builds={builds} saved={saved} onEdit={edit} onPoutch={onPoutch} onStart={onFight} onClose={() => setLobby(false)} />}
    </FullPage>
  );
}
