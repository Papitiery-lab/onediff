"use client";

import { ArrowLeftRight, ChevronDown, ClipboardList, Crosshair, FastForward, Flag, Link as LinkIcon, RotateCcw, Save, Shield, Sparkles, Swords } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useEffectEvent, useMemo, useRef, useState, type ReactNode } from "react";
import { toast } from "@/components/common/toaster";
import { Link, useRouter } from "@/i18n/navigation";
import type { Lang } from "@/i18n/format";
import { cn } from "@/lib/utils";
import { effectiveness, ITEMS, MOVES, moveName, speciesById, speciesByName, speciesName, TYPE_COLOR, typePillStyle, type PType, abilityName, itemName, descText } from "../dex";
import type { SetData } from "../showdown";
import { LogReader, type LogEntry } from "../arena/log";
import { reviewBattle } from "../arena/review";
import { ARENA_VERSION, type ArenaRequest, type FromEngine, type MonView, type Snapshot, type ToEngine } from "../arena/types";
import { fetchPreset } from "./hooks";
import { ItemIcon, MonSprite, TypeBadgeView } from "./marks";
import { MODE_PICKS, newId, rememberDuelTeam, useBattles, useTeams, type Mode } from "./my-data";
import { TeamPicker, useNamedTeams, type ArenaTeam, type NamedTeam } from "./team-picker";
import { TeamSheet } from "./team-sheet";

export type { ArenaTeam };

const BUILDER_KEY = "1diff:pokemon:team";
const SITE_NAME = "1DIFF";
const btn = "inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors disabled:opacity-50";

/** Attacks, item, nature and points for the Pokémon saved without them (reference teams): the ladder's usual set. */
export async function complete(sets: SetData[]): Promise<SetData[]> {
  return Promise.all(
    sets.map(async (s) => {
      if (s.moves.filter(Boolean).length) return s;
      const p = await fetchPreset(s.species);
      if (!p) return s;
      const spent = Object.values(s.points).some((v) => v > 0);
      return { ...s, moves: p.moves, item: s.item || p.item, ability: s.ability || p.ability, nature: s.nature || p.nature, points: spent ? s.points : p.points };
    }),
  );
}

type Phase = "setup" | "loading" | "battle";

/**
 * What the screen shows while a turn is replayed: the last picture of the battle, with the HP, K.O., statuses and
 * Pokémon on the field changed line by line, so each attack and its damage can be seen in turn.
 */
type Over = { hp: Record<string, [number, number]>; fainted: Record<string, boolean>; status: Record<string, string>; active: Record<string, string> };
const NO_OVER: Over = { hp: {}, fainted: {}, status: {}, active: {} };
/** The attack being played, the Pokémon hit, and the numbers that float over them. */
type Fx = { n: number; attacker?: string; targets: string[]; move?: { id: string; mon: string; side: string }; pops: Record<string, { n: number; text: string; tone: "bad" | "good" | "info" }> };
const NO_FX: Fx = { n: 0, targets: [], pops: {} };

/** "p2a: Garchomp" → side "p2", place 0, name "Garchomp". */
function ident(s = "") {
  const m = /^(p\d)([a-z]?):\s*(.*)$/.exec(s.trim());
  return m ? { side: m[1], pos: m[2] ? m[2].charCodeAt(0) - 97 : -1, name: m[3], key: `${m[1]}:${m[3]}` } : null;
}
function hpOf(cond = ""): [number, number] {
  if (!cond || cond.endsWith("fnt")) return [0, 100];
  const [a, b] = cond.split(" ")[0].split("/").map(Number);
  return [a || 0, b || 100];
}

/** The picture of a side once the replayed lines are applied. */
function sideView(snap: Snapshot, n: 0 | 1, over: Over): Snapshot["sides"][number] {
  const side = `p${n + 1}`;
  const base = snap.sides[n];
  // Places taken during the replay: the Pokémon sent there takes it, the one that was there goes back to the bench.
  const sent = new Map<string, number>();
  for (const [k, name] of Object.entries(over.active)) if (k.startsWith(`${side}:`) && name) sent.set(name, Number(k.split(":")[1]));
  const taken = new Set(sent.values());
  const mons = base.mons.map((m) => {
    const k = `${side}:${m.name}`;
    const place = m.name && sent.has(m.name) ? sent.get(m.name)! : m.active >= 0 && taken.has(m.active) ? -1 : m.active;
    const hp = over.hp[k];
    return {
      ...m,
      hp: hp ? hp[0] : m.hp,
      maxhp: hp ? hp[1] : m.maxhp,
      fainted: over.fainted[k] ?? m.fainted,
      status: over.status[k] ?? m.status,
      active: place,
      seen: m.seen || place >= 0,
    };
  });
  return { ...base, mons };
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** How the battle screen talks to an engine: the Web Worker against 1DIFF, or the server for a battle between players. */
export type Transport = { send: (m: ToEngine) => void; close: () => void };
/** What the end of a battle needs to be saved in "Mes résultats". */
export type BattleRecord = { snap: Snapshot; lines: string[]; log: LogEntry[]; lead: string[]; oppLead: string[] };

/** A page kept by the browser from an older version of the site talks to the engine in an older way: reload once. */
function staleEngine() {
  try {
    if (sessionStorage.getItem("1diff:arena-reload")) return;
    sessionStorage.setItem("1diff:arena-reload", "1");
  } catch {}
  const clear = typeof caches !== "undefined" ? caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith("1diff-")).map((k) => caches.delete(k)))) : Promise.resolve();
  void clear.finally(() => location.reload());
}

/**
 * The battle itself: the field, the player's choices and the log. Each update from the engine is replayed line by
 * line (attack, damage, K.O.) at a readable pace. `connect` opens the engine; `local` battles stop for good when the
 * page is left (nothing keeps running in the background), the others pick up where they were.
 */
/**
 * "My team" during the battle: what each of my Pokémon does (attacks, ability, item, stats) and its HP now, folded
 * away so the field stays in view.
 */
function MyTeamPanel({ me, sets }: { me: Snapshot["sides"][number]; sets?: SetData[] }) {
  const t = useTranslations("PokemonArena");
  const [open, setOpen] = useState(false);
  const mons = me.mons.filter((m) => m.brought !== false);
  // The sets brought to the battle, in the battle's order; the battle's own data fills in what the sets lack.
  const shown: { set: SetData; mon: MonView }[] = mons.map((m) => {
    const set = sets?.find((s) => baseId(s.species) === baseId(m.species));
    return {
      mon: m,
      set: set
        ? { ...set, species: m.species }
        : { species: m.species, item: m.item, ability: m.ability, nature: "", moves: m.moves, points: { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 } },
    };
  });
  if (!shown.length) return null;
  return (
    <section className="rounded-xl border border-border bg-card">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex w-full items-center gap-2 p-3 text-left text-sm font-semibold">
        <ClipboardList className="size-4 text-brand-text" aria-hidden /> {t("sheet.myTeam")}
        <span className="text-xs font-normal text-muted-foreground">{t("sheet.myTeamHint")}</span>
        <ChevronDown className={cn("ml-auto size-4 transition-transform", open && "rotate-180")} aria-hidden />
      </button>
      {open && (
        <TeamSheet className="border-t border-border p-3" sets={shown.map((x) => x.set)} live={(_, i) => ({ hp: shown[i].mon.hp, maxhp: shown[i].mon.maxhp, fainted: shown[i].mon.fainted })} />
      )}
    </section>
  );
}

export function BattleStage(p: {
  connect: (onMsg: (m: FromEngine) => void, seen: number) => Transport;
  foeName: string;
  meName: string;
  local: boolean;
  waitText: string;
  facing?: string;
  extra?: ReactNode;
  /** My team as picked (nature and stat points included), for the "my team" sheet; else read from the battle. */
  mySets?: SetData[];
  end: (r: BattleRecord) => ReactNode;
  stopped: ReactNode;
  onFail: (message: string) => void;
}) {
  const t = useTranslations("PokemonArena");
  const tLog = useTranslations("PokemonArena.log");
  const lang = useLocale() as Lang;
  const [snap, setSnap] = useState<Snapshot | null>(null);
  const snapRef = useRef<Snapshot | null>(null);
  const [over, setOver] = useState<Over>(NO_OVER);
  const [fx, setFx] = useState<Fx>(NO_FX);
  const [request, setRequest] = useState<ArenaRequest | null>(null);
  const [playing, setPlaying] = useState(false);
  const [log, setLog] = useState<LogEntry[]>([]);
  const [stopped, setStopped] = useState(false);
  const [quit, setQuit] = useState(false);
  /** Key ("p1:Name") of the Pokémon whose turn it is to choose, lit up on the field. */
  const [acting, setActing] = useState<string | null>(null);
  /** While an attack waits for its target: the Pokémon that can be clicked on the field, each with what it does. */
  const [targeting, setTargeting] = useState<Record<string, () => void> | null>(null);
  const [record, setRecord] = useState<Omit<BattleRecord, "snap" | "log"> | null>(null);
  const stage = useRef<HTMLDivElement>(null);
  const shown = !!snap;
  // When the battle appears, the page scrolls once to it: on a phone the title and intro would otherwise fill the
  // screen, and the field, the attacks and the log no longer need any scrolling between turns.
  useEffect(() => {
    if (shown) stage.current?.scrollIntoView({ block: "start", behavior: "smooth" });
  }, [shown]);
  const transport = useRef<Transport | null>(null);
  const reader = useRef<LogReader | null>(null);
  const lines = useRef<string[]>([]);
  const queue = useRef<FromEngine[]>([]);
  const busy = useRef(false);
  const skip = useRef(false);
  const first = useRef<{ lead: string[]; oppLead: string[] }>({ lead: [], oppLead: [] });
  const { connect, local, onFail } = p;

  /** Replays each update line by line: the attack shows, then the damage, then the K.O., at a readable pace. */
  async function drain() {
    if (busy.current) return;
    busy.current = true;
    const calm = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const wait = (ms: number) => (skip.current ? Promise.resolve() : sleep(calm ? Math.min(ms, 150) : ms));
    while (queue.current.length) {
      const msg = queue.current.shift()!;
      if (msg.t === "fail") {
        onFail(msg.message);
        continue;
      }
      if (msg.v !== ARENA_VERSION) {
        staleEngine();
        continue;
      }
      if (msg.error) toast(t("invalid"));
      lines.current.push(...msg.lines);
      // The very first picture (team preview) has nothing to replay.
      const animate = msg.snap.turn > 0 && msg.lines.length > 0 && snapRef.current !== null;
      if (animate) {
        setPlaying(true);
        setRequest(null);
        let o: Over = { ...NO_OVER, hp: {}, fainted: {}, status: {}, active: {} };
        let f: Fx = { ...NO_FX, pops: {} };
        for (const line of msg.lines) {
          const entry = reader.current!.read(line);
          if (entry) setLog((cur) => [...cur, entry]);
          const [, cmd, a0, a1, a2] = line.split("|");
          const who = ident(a0);
          if (cmd === "move" && who) {
            f = { n: f.n + 1, attacker: who.key, targets: [], move: { id: (a1 ?? "").toLowerCase().replace(/[^a-z0-9]/g, ""), mon: who.name, side: who.side }, pops: {} };
            setFx(f);
            await wait(650);
          } else if ((cmd === "switch" || cmd === "drag") && who) {
            o = { ...o, active: { ...o.active, [`${who.side}:${who.pos}`]: who.name }, hp: { ...o.hp, [who.key]: hpOf(a2) }, fainted: { ...o.fainted, [who.key]: false } };
            setOver(o);
            await wait(350);
          } else if ((cmd === "-damage" || cmd === "-heal") && who) {
            const base = snapRef.current?.sides[who.side === "p1" ? 0 : 1].mons.find((m) => m.name === who.name);
            const before = o.hp[who.key] ?? (base ? ([base.hp, base.maxhp] as [number, number]) : undefined);
            const now = hpOf(a1);
            const prev = before ? (100 * before[0]) / before[1] : null;
            const diff = prev === null ? 0 : Math.round(Math.abs(prev - (100 * now[0]) / now[1]));
            o = { ...o, hp: { ...o.hp, [who.key]: now } };
            f = { ...f, n: f.n + 1, targets: cmd === "-damage" ? [...f.targets, who.key] : f.targets, pops: { ...f.pops, [who.key]: { n: f.n + 1, text: `${cmd === "-damage" ? "−" : "+"}${diff || ""}${diff ? " %" : ""}`, tone: cmd === "-damage" ? "bad" : "good" } } };
            setOver(o);
            setFx(f);
            await wait(550);
          } else if (cmd === "faint" && who) {
            o = { ...o, fainted: { ...o.fainted, [who.key]: true }, hp: { ...o.hp, [who.key]: [0, o.hp[who.key]?.[1] ?? 100] } };
            setOver(o);
            await wait(500);
          } else if ((cmd === "-supereffective" || cmd === "-crit" || cmd === "-resisted" || cmd === "-immune" || cmd === "-miss") && who) {
            const text = cmd === "-supereffective" ? t("fx.super") : cmd === "-crit" ? t("fx.crit") : cmd === "-resisted" ? t("fx.resisted") : cmd === "-immune" ? t("fx.immune") : t("fx.miss");
            const target = cmd === "-miss" ? (ident(a1)?.key ?? who.key) : who.key;
            f = { ...f, n: f.n + 1, pops: { ...f.pops, [target]: { n: f.n + 1, text, tone: cmd === "-supereffective" || cmd === "-crit" ? "good" : "info" } } };
            setFx(f);
            await wait(300);
          } else if ((cmd === "-status" || cmd === "-curestatus") && who) {
            o = { ...o, status: { ...o.status, [who.key]: cmd === "-status" ? a1 : "" } };
            setOver(o);
            await wait(250);
          } else if (cmd === "turn") {
            await wait(200);
          }
        }
        setFx(NO_FX);
      } else {
        const entries = msg.lines.map((l) => reader.current!.read(l)).filter((e): e is LogEntry => !!e);
        if (entries.length) setLog((cur) => [...cur, ...entries]);
      }
      snapRef.current = msg.snap;
      setSnap(msg.snap);
      setOver(NO_OVER);
      setRequest(msg.request);
      // The Pokémon sent first, for "Mes résultats".
      if (!first.current.lead.length && msg.snap.turn >= 1) {
        const act = (n: 0 | 1) => msg.snap.sides[n].mons.filter((m) => m.active >= 0).sort((a, b) => a.active - b.active).map((m) => m.species);
        first.current = { lead: act(0), oppLead: act(1) };
      }
      if (msg.snap.ended) setRecord({ lines: [...lines.current], ...first.current });
    }
    setPlaying(false);
    skip.current = false;
    busy.current = false;
  }

  useEffect(() => {
    // Opened again after the page was hidden: a battle against 1DIFF has stopped for good (its engine was closed);
    // before any message (a second mount in development) it simply starts.
    if (local && lines.current.length > 0) {
      setStopped(true);
      return;
    }
    reader.current ??= new LogReader((k, v) => tLog(k as Parameters<typeof tLog>[0], v), lang, p.foeName, p.meName);
    const tr = connect((m) => {
      queue.current.push(m);
      void drain();
    }, lines.current.length);
    transport.current = tr;
    return () => {
      tr.close();
      transport.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [connect, local]);

  const send = (m: ToEngine) => transport.current?.send(m);

  if (stopped) return <>{p.stopped}</>;
  if (!snap) {
    return <div className="animate-pulse rounded-xl border border-border bg-card p-6 text-sm text-muted-foreground">{t("loading")}</div>;
  }

  const foe = sideView(snap, 1, over);
  const me = sideView(snap, 0, over);
  const ended = snap.ended && !playing && !!record;
  return (
    <div ref={stage} className="grid scroll-mt-20 gap-3 sm:gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="space-y-2.5 sm:space-y-4">
        <Field snap={snap} lang={lang} foeName={p.foeName} />
        <div className={cn("pkm-arena relative space-y-2 overflow-hidden rounded-2xl border border-border p-2.5 sm:space-y-3 sm:p-4", snap.weather && FIELD_KEYS[snap.weather] && `pkm-arena-${FIELD_KEYS[snap.weather]}`)}>
          <SideRow side={foe} foe foeName={p.foeName} lang={lang} preview={!!request?.teamPreview} fx={fx} acting={acting} targeting={targeting} />
          <MoveBanner fx={fx} lang={lang} />
          <SideRow side={me} foeName={p.foeName} lang={lang} preview={!!request?.teamPreview} fx={fx} acting={ended ? null : acting} targeting={targeting} />
        </div>
        {ended ? (
          p.end({ snap, log, ...record })
        ) : request && !playing ? (
          <Actions key={`${snap.turn}-${request.teamPreview ? "p" : request.forceSwitch ? "s" : "m"}-${log.length}`} request={request} snap={snap} lang={lang} onChoose={(choice) => send({ t: "choose", choice })} onActing={setActing} onTarget={setTargeting} />
        ) : (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card p-4 text-sm text-muted-foreground">
            <span className={cn(playing && "animate-pulse")}>{playing ? t("playing") : p.waitText}</span>
            {playing && (
              <button type="button" onClick={() => (skip.current = true)} className={cn(btn, "border border-border px-3 py-1.5 hover:bg-muted")}>
                <FastForward className="size-4" aria-hidden /> {t("skip")}
              </button>
            )}
          </div>
        )}
        {!ended && p.extra}
        <MyTeamPanel me={me} sets={p.mySets} />
        <div className="flex flex-wrap items-center justify-between gap-3">
          {p.facing ? <p className="text-xs text-muted-foreground">{p.facing}</p> : <span />}
          {!snap.ended && (
            quit ? (
              <span className="flex items-center gap-2 text-sm">
                {t("forfeitAsk")}
                <button type="button" onClick={() => { setQuit(false); send({ t: "forfeit" }); }} className={cn(btn, "bg-danger px-3 py-1.5 text-white hover:opacity-90")}>{t("forfeitYes")}</button>
                <button type="button" onClick={() => setQuit(false)} className={cn(btn, "border border-border px-3 py-1.5 hover:bg-muted")}>{t("forfeitNo")}</button>
              </span>
            ) : (
              <button type="button" onClick={() => setQuit(true)} className={cn(btn, "px-3 py-1.5 text-muted-foreground hover:text-danger")}>
                <Flag className="size-4" aria-hidden /> {t("forfeit")}
              </button>
            )
          )}
        </div>
      </div>
      <Log entries={log} />
    </div>
  );
}

/** The teams the player can pick: the builder's, their saved ones, then the reference teams, all named. */
export function useArenaTeams(references: ArenaTeam[]) {
  const t = useTranslations("PokemonArena");
  const [teams, updateTeams, ready] = useTeams();
  const [builder, setBuilder] = useState<SetData[]>([]);
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(BUILDER_KEY) ?? "null") as { team?: SetData[] } | null;
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (saved?.team?.length) setBuilder(saved.team.filter((s) => speciesById(s.species)));
    } catch {}
  }, []);

  const raw = useMemo<ArenaTeam[]>(
    () => [
      ...(builder.length ? [{ id: "builder", label: t("builderTeam"), sets: builder }] : []),
      ...teams.filter((x) => x.sets.length >= 3).map((x) => ({ id: `saved:${x.id}`, label: x.name, sets: x.sets })),
      ...references.map((r) => ({ ...r, id: `ref:${r.id}` })),
    ],
    [builder, teams, references, t],
  );
  const isMine = useMemo(() => (x: ArenaTeam) => !x.id.startsWith("ref:"), []);
  const all = useNamedTeams(raw, isMine);
  const refs = useMemo(() => all.filter((x) => x.id.startsWith("ref:")).map((x) => ({ ...x, id: x.id.slice(4), mine: false })), [all]);

  /** Deletes one of the player's teams (the builder's or a saved one); reference teams stay. */
  const remove = (id: string) => {
    if (id === "builder") {
      try {
        localStorage.removeItem(BUILDER_KEY);
      } catch {}
      setBuilder([]);
    } else if (id.startsWith("saved:")) updateTeams((cur) => cur.filter((x) => x.id !== id.slice(6)));
    toast(t("teamDeleted"));
  };
  return { all, refs, remove, ready };
}

/** An engine already loaded and waiting for the next battle (module level: it is not part of what the page draws). */
let warmEngine: Worker | null = null;
const spawnEngine = () => new Worker(new URL("../arena/battle.worker.ts", import.meta.url), { type: "module" });

export function TeamBattle({ references, signedIn, initialOpp }: { references: ArenaTeam[]; signedIn: boolean; initialOpp?: string }) {
  const t = useTranslations("PokemonArena");
  const { all: mine, refs: refsNamed, remove: removeTeam, ready: teamsReady } = useArenaTeams(references);

  const [mode, setMode] = useState<Mode>("double");
  const [myId, setMyId] = useState("");
  const [oppId, setOppId] = useState(initialOpp ?? "random");
  const my = mine.find((x) => x.id === myId) ?? mine[0];

  const [phase, setPhase] = useState<Phase>("setup");
  const [failed, setFailed] = useState("");
  const [run, setRun] = useState<{ n: number; my: NamedTeam; opp: NamedTeam; mode: Mode; p1: SetData[]; p2: SetData[] } | null>(null);
  const [saved, setSaved] = useState(false);
  const [, updateBattles] = useBattles();

  const start = async (again?: boolean) => {
    const ctx = again && run ? { my: run.my, opp: run.opp, mode: run.mode } : my ? { my, opp: pickOpp(), mode } : null;
    if (!ctx) return;
    setFailed("");
    setPhase("loading");
    setSaved(false);
    const [p1, p2] = await Promise.all([complete(ctx.my.sets), complete(ctx.opp.sets)]);
    setRun((cur) => ({ ...ctx, p1, p2, n: (cur?.n ?? 0) + 1 }));
    setPhase("battle");
  };

  function pickOpp(): NamedTeam {
    const pool = refsNamed.filter((r) => `ref:${r.id}` !== my?.id);
    const chosen = refsNamed.find((r) => r.id === oppId);
    return chosen ?? pool[Math.floor(Math.random() * pool.length)] ?? refsNamed[0];
  }

  // The engine weighs about 1 MB compressed: it is fetched and read while the visitor picks the teams, so the battle
  // starts at once. Skipped when the browser asks to save data.
  useEffect(() => {
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (conn?.saveData) return;
    const make = () => {
      warmEngine ??= spawnEngine();
    };
    const timer = window.setTimeout(make, 1200);
    return () => {
      window.clearTimeout(timer);
      warmEngine?.terminate();
      warmEngine = null;
    };
  }, []);

  const connect = useMemo(() => {
    if (!run) return null;
    return (onMsg: (m: FromEngine) => void): Transport => {
      const w = warmEngine ?? spawnEngine();
      warmEngine = null;
      w.onmessage = (e: MessageEvent<FromEngine>) => onMsg(e.data);
      w.onerror = () => onMsg({ t: "fail", message: t("loadError") });
      w.postMessage({ t: "start", start: { mode: run.mode, p1: { name: t("you"), sets: run.p1 }, p2: { name: SITE_NAME, sets: run.p2 } } } satisfies ToEngine);
      return { send: (m) => w.postMessage(m), close: () => w.terminate() };
    };
  }, [run, t]);

  const saveResult = (r: BattleRecord) => {
    if (!run) return;
    updateBattles((cur) => [
      {
        id: newId(),
        at: new Date().toISOString(),
        mode: run.mode,
        win: r.snap.winner === "p1",
        teamId: run.my.id.startsWith("saved:") ? run.my.id.slice(6) : "",
        picks: r.snap.sides[0].mons.map((m) => baseId(m.species)),
        lead: r.lead.map(baseId),
        opp: run.opp.sets.map((s) => s.species),
        oppLead: r.oppLead.map(baseId),
        oppName: `${SITE_NAME} · ${run.opp.title}`.slice(0, 60),
        timeline: [...r.log.filter((e) => e.kind === "ko" || e.kind === "end").map((e) => e.text), t("turns", { n: r.snap.turn })].slice(0, 60),
        lesson: "",
        training: true,
        review: reviewBattle(r.lines, { brought: r.snap.sides[0].mons.length, hadMegaStone: run.p1.some((s) => !!ITEMS[s.item]?.mega), mySets: run.p1 }),
      },
      ...cur,
    ]);
    setSaved(true);
    toast(t("savedResult"));
  };

  if (phase !== "battle" || !run || !connect) {
    return (
      <Setup
        {...{ mode, setMode, mine, my, setMyId, oppId, setOppId, references: refsNamed, ready: teamsReady, loading: phase === "loading", failed, signedIn }}
        onStart={() => start()}
        onRemove={removeTeam}
      />
    );
  }

  const again = (
    <div className="flex flex-wrap gap-2">
      <button type="button" onClick={() => start(true)} className={cn(btn, "border border-border hover:bg-muted")}>
        <RotateCcw className="size-4" aria-hidden /> {t("rematch")}
      </button>
      <button type="button" onClick={() => setPhase("setup")} className={cn(btn, "border border-border hover:bg-muted")}>
        {t("changeTeams")}
      </button>
    </div>
  );
  return (
    <BattleStage
      key={run.n}
      connect={connect}
      local
      foeName={SITE_NAME}
      meName={t("you")}
      waitText={t("waiting")}
      facing={t("facing", { team: run.opp.title })}
      mySets={run.p1}
      onFail={(m) => {
        setFailed(m);
        setPhase("setup");
      }}
      stopped={
        <section className="space-y-3 rounded-xl border border-border bg-card p-5">
          <p className="text-lg font-bold">{t("stoppedTitle")}</p>
          <p className="text-sm text-muted-foreground">{t("stoppedHint")}</p>
          {again}
        </section>
      }
      end={(r) => (
        <EndPanel snap={r.snap} winHint={t("wonHint")} lostHint={t("lostHint")}>
          <button type="button" onClick={() => saveResult(r)} disabled={saved} className={cn(btn, "bg-brand text-on-brand hover:opacity-90")}>
            <Save className="size-4" aria-hidden /> {saved ? t("saved") : t("saveResult")}
          </button>
          {again}
          {saved && <Link href="/pokemon-champions/joueur" className={cn(btn, "text-brand-text hover:underline")}>{t("seeResults")}</Link>}
        </EndPanel>
      )}
    />
  );
}

/** Won, lost or draw, with what to do next. */
export function EndPanel({ snap, winHint, lostHint, children }: { snap: Snapshot; winHint: string; lostHint: string; children: ReactNode }) {
  const t = useTranslations("PokemonArena");
  return (
    <section className={cn("space-y-3 rounded-xl border p-5", snap.winner === "p1" ? "border-success/50 bg-success/10" : "border-border bg-card")}>
      <p className="text-2xl font-bold">{snap.winner === "p1" ? t("won") : snap.winner === "p2" ? t("lost") : t("draw")}</p>
      <p className="text-sm text-muted-foreground">{snap.winner === "p1" ? winHint : lostHint}</p>
      <div className="flex flex-wrap gap-2">{children}</div>
    </section>
  );
}

/** Méga forms back to the Pokémon brought ("charizardmegay" → "charizard"), as the player saved their team. */
export const baseId = (id: string) => {
  const sp = speciesById(id);
  return sp?.mega ? (speciesById(sp.base.toLowerCase().replace(/[^a-z0-9]/g, ""))?.id ?? id) : id;
};

function Setup(p: {
  mode: Mode;
  setMode: (m: Mode) => void;
  mine: NamedTeam[];
  my: NamedTeam | undefined;
  setMyId: (id: string) => void;
  oppId: string;
  setOppId: (id: string) => void;
  references: NamedTeam[];
  ready: boolean;
  loading: boolean;
  failed: string;
  signedIn: boolean;
  onStart: () => void;
  onRemove: (id: string) => void;
}) {
  const t = useTranslations("PokemonArena");
  const router = useRouter();
  const [inviting, setInviting] = useState(false);
  const invite = async () => {
    if (!p.my) return;
    setInviting(true);
    try {
      const team = await complete(p.my.sets);
      const res = await fetch("/api/pokemon/duel", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ mode: p.mode, team, title: p.my.title }) });
      const data = (await res.json()) as { id?: string };
      if (!res.ok || !data.id) throw new Error();
      rememberDuelTeam(data.id, p.my.id);
      router.push(`/pokemon-champions/combat/duel/${data.id}`);
    } catch {
      toast(t("duel.error"));
      setInviting(false);
    }
  };
  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_17rem] lg:items-start">
    <section className="space-y-6 rounded-xl border border-border bg-card p-5">
      <div className="flex flex-wrap items-center gap-3">
        {/* 10/12: VGC doubles only (Martin). The solo engine stays for old saved battles. */}
        <div role="group" aria-label={t("mode")} className="flex rounded-lg border border-border p-0.5">
          {(["double"] as const).map((m) => (
            <button key={m} type="button" aria-pressed={p.mode === m} onClick={() => p.setMode(m)} className={cn("rounded-md px-4 py-1.5 text-sm font-semibold transition-colors", p.mode === m ? "bg-brand text-on-brand" : "text-muted-foreground hover:text-foreground")}>
              {t(m)}
            </button>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">{t(`${p.mode}Hint`, { n: MODE_PICKS[p.mode].picks })}</p>
      </div>

      <div className="space-y-2">
        <h2 className="text-lg font-bold">{t("step1")}</h2>
        {p.ready && !p.mine.some((x) => x.mine) && (
          <p className="text-xs text-muted-foreground">
            {t("noOwnTeam")} <Link href="/pokemon-champions/constructeur" className="font-medium text-brand-text hover:underline">{t("buildTeam")}</Link>
          </p>
        )}
        <TeamPicker teams={p.mine} value={p.my?.id ?? ""} onChange={p.setMyId} onRemove={p.onRemove} />
        {p.my && !p.my.href && <TeamDetail key={p.my.id} team={p.my} />}
      </div>

      <div className="space-y-2">
        <h2 className="text-lg font-bold">{t("step2")}</h2>
        {/* Same catalogue as the step above: shown folded, with the current choice, so the page stays short on a phone. */}
        <details className="group rounded-xl border border-border bg-card">
          <summary className="flex min-h-12 cursor-pointer items-center justify-between gap-3 px-4 py-2 text-sm">
            <span className="min-w-0 truncate font-semibold">{p.oppId === "random" ? t("randomTeam") : (p.references.find((x) => x.id === p.oppId)?.title ?? t("randomTeam"))}</span>
            <span className="shrink-0 font-semibold text-brand-text group-open:hidden">{t("changeOpp")}</span>
            <span className="hidden shrink-0 font-semibold text-brand-text group-open:inline">{t("hideOpp")}</span>
          </summary>
          <div className="border-t border-border p-3">
            <TeamPicker teams={p.references} value={p.oppId} onChange={p.setOppId} random />
          </div>
        </details>
      </div>

    </section>
    {/* Always in view: beside the choices on a big screen, stuck to the bottom of the screen on a phone. */}
    <aside className="sticky bottom-[4.5rem] z-20 space-y-2 rounded-xl border border-brand/50 bg-card/95 p-3 shadow-lg backdrop-blur lg:top-[calc(var(--header-h)+1rem)] lg:bottom-auto lg:space-y-3 lg:p-4">
      {p.my && <p className="hidden text-sm font-medium lg:block">{t("youPlay", { team: p.my.title })}</p>}
      <div className="flex flex-wrap gap-2 lg:flex-col">
        <button type="button" onClick={p.onStart} disabled={!p.my || p.loading || !p.references.length} className={cn(btn, "min-w-0 flex-1 justify-center bg-brand px-3 py-2 text-sm text-on-brand hover:opacity-90 lg:px-5 lg:py-2.5 lg:text-base")}>
          <Swords className="size-5" aria-hidden /> {p.loading ? t("loading") : t("start")}
        </button>
        {p.signedIn ? (
          <button type="button" onClick={invite} disabled={!p.my || inviting} className={cn(btn, "min-w-0 flex-1 justify-center border border-info/60 px-3 text-sm leading-tight hover:bg-info/10")}>
            <LinkIcon className="size-4" aria-hidden /> {inviting ? t("loading") : t("duel.invite")}
          </button>
        ) : (
          <Link href="/compte" className={cn(btn, "min-w-0 flex-1 justify-center border border-info/60 px-3 text-sm leading-tight hover:bg-info/10")}>{t("duel.signIn")}</Link>
        )}
      </div>
      <p className="hidden text-xs text-muted-foreground lg:block">{t("duel.inviteHint")}</p>
      {p.failed && <p className="text-sm text-danger">{p.failed}</p>}
    </aside>
    </div>
  );
}

/** "See my team": the picked team in full, its reference sets completed with the ladder's usual attacks and stats. */
function TeamDetail({ team }: { team: NamedTeam }) {
  const t = useTranslations("PokemonArena");
  const [open, setOpen] = useState(false);
  const [sets, setSets] = useState<SetData[] | null>(null);
  const toggle = () => {
    setOpen(!open);
    if (!sets) void complete(team.sets).then(setSets, () => setSets(team.sets));
  };
  return (
    <div className="rounded-xl border border-border">
      <button type="button" aria-expanded={open} onClick={toggle} className="flex w-full items-center gap-2 p-3 text-left text-sm font-semibold">
        <ClipboardList className="size-4 text-brand-text" aria-hidden /> {t("sheet.see", { team: team.title })}
        <ChevronDown className={cn("ml-auto size-4 transition-transform", open && "rotate-180")} aria-hidden />
      </button>
      {open && (
        <div className="space-y-2 border-t border-border p-3">
          {sets ? <TeamSheet sets={sets} /> : <p className="animate-pulse text-sm text-muted-foreground">{t("loading")}</p>}
          {sets && !team.mine && <p className="text-xs text-muted-foreground">{t("sheet.refHint")}</p>}
        </div>
      )}
    </div>
  );
}

const FIELD_KEYS: Record<string, "rain" | "sun" | "sand" | "snow"> = {
  raindance: "rain", sunnyday: "sun", sandstorm: "sand", snowscape: "snow", hail: "snow", primordialsea: "rain", desolateland: "sun",
};

function Field({ snap, lang, foeName }: { snap: Snapshot; lang: Lang; foeName: string }) {
  const t = useTranslations("PokemonArena");
  const chips = [
    snap.weather && FIELD_KEYS[snap.weather] ? t(`log.weatherName.${FIELD_KEYS[snap.weather]}`) : "",
    snap.terrain ? moveName(snap.terrain, lang) : "",
    ...snap.pseudo.map((id) => moveName(id, lang)),
    ...snap.sides[0].conditions.map((id) => `${moveName(id, lang)} (${t("you")})`),
    ...snap.sides[1].conditions.map((id) => `${moveName(id, lang)} (${foeName})`),
  ].filter(Boolean);
  return (
    <div className="flex flex-wrap items-center gap-2 text-sm">
      <span className="rounded-md bg-muted px-2.5 py-1 font-mono font-semibold tabular-nums">{snap.turn ? t("turnN", { n: snap.turn }) : t("preview")}</span>
      {chips.map((c) => <span key={c} className="rounded-full border border-info/40 bg-info/10 px-2.5 py-0.5 text-xs font-medium">{c}</span>)}
    </div>
  );
}

/** The attack being played, between the two sides: who uses what, in the attack's type colour. */
function MoveBanner({ fx, lang }: { fx: Fx; lang: Lang }) {
  const t = useTranslations("PokemonArena");
  const mv = fx.move ? MOVES[fx.move.id] : undefined;
  const sp = fx.move ? speciesByName(fx.move.mon) : undefined;
  return (
    <div className="flex h-8 items-center justify-center sm:h-11" aria-live="polite">
      {fx.move && (
        <span
          key={fx.n}
          className="pkm-pop inline-flex max-w-full items-center gap-2 truncate rounded-full px-3 py-1 text-xs font-bold sm:px-4 sm:py-1.5 sm:text-sm shadow-lg"
          style={typePillStyle(mv?.type ?? "Normal")}
        >
          {sp && <MonSprite species={sp} size={28} />}
          {t("uses", { mon: sp ? speciesName(sp, lang) : fx.move.mon, move: moveName(fx.move.id, lang) })}
        </span>
      )}
    </div>
  );
}

const STATUS_COLOR: Record<string, string> = { brn: "#d4571f", par: "#c79a0c", slp: "#7d7d6f", psn: "#8a3d9c", tox: "#8a3d9c", frz: "#3aa6a6" };

function HpBar({ hp, maxhp }: { hp: number; maxhp: number }) {
  const share = maxhp ? hp / maxhp : 0;
  const color = share > 0.5 ? "bg-success" : share > 0.2 ? "bg-warning" : "bg-danger";
  return (
    <span className="relative block h-2.5 w-full overflow-hidden rounded-full bg-muted" role="meter" aria-valuemin={0} aria-valuemax={maxhp} aria-valuenow={hp}>
      {/* The lost part fades out behind the bar, so a hit reads as a chunk going away. */}
      <span className="absolute inset-y-0 left-0 rounded-full bg-danger/50 transition-[width] delay-300 duration-700" style={{ width: `${Math.max(0, Math.min(100, share * 100))}%` }} />
      <span className={cn("absolute inset-y-0 left-0 rounded-full transition-[width,background-color] duration-500 ease-out", color)} style={{ width: `${Math.max(0, Math.min(100, share * 100))}%` }} />
    </span>
  );
}

function MonCard({ mon, foe, lang, fx, side, lit, onAim }: { mon: MonView; foe?: boolean; lang: Lang; fx: Fx; side: string; lit?: boolean; onAim?: () => void }) {
  const t = useTranslations("PokemonArena");
  const card = useRef<HTMLDivElement>(null);
  const key = `${side}:${mon.name}`;
  const attacking = fx.attacker === key;
  const hit = fx.targets.includes(key);
  // The attacker leaps toward the other side; a Pokémon hit shakes and flashes. Skipped when motion is reduced.
  useEffect(() => {
    const el = card.current;
    if (!el || (!attacking && !hit) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (attacking) {
      const dy = foe ? 14 : -14;
      el.animate([{ transform: "none" }, { transform: `translateY(${dy}px) scale(1.03)` }, { transform: "none" }], { duration: 420, easing: "cubic-bezier(.3,1.4,.5,1)" });
    } else {
      el.animate(
        [{ transform: "none", filter: "none" }, { transform: "translateX(-6px)", filter: "brightness(1.8)" }, { transform: "translateX(6px)" }, { transform: "translateX(-3px)" }, { transform: "none", filter: "none" }],
        { duration: 380, easing: "ease-out" },
      );
    }
  }, [fx.n, attacking, hit, foe]);
  const sp = speciesById(mon.species);
  if (!sp) return null;
  const boosts = Object.entries(mon.boosts);
  const pop = fx.pops[key];
  const Tag = onAim ? "button" : "div";
  return (
    <Tag
      ref={card as never}
      type={onAim ? "button" : undefined}
      onClick={onAim}
      aria-label={onAim ? t("aimAt", { mon: speciesName(sp, lang) }) : undefined}
      className={cn(
        "relative flex min-w-0 flex-1 items-center gap-2 rounded-xl border bg-card/90 p-2 text-left backdrop-blur-sm transition-[opacity,box-shadow,transform] sm:gap-3 sm:p-3",
        foe ? "border-danger/30" : "border-info/40",
        mon.fainted && "opacity-40 grayscale",
        lit && "pkm-lit border-brand ring-2 ring-brand",
        onAim && "pkm-aim cursor-crosshair border-danger ring-2 ring-danger hover:scale-[1.02]",
      )}
    >
      {lit && <span className="absolute -top-2.5 left-3 rounded-full bg-brand px-2 text-xs font-bold tracking-wide text-on-brand uppercase">{t("yourTurn")}</span>}
      {onAim && <Crosshair className="absolute top-1.5 right-1.5 size-4 text-danger" aria-hidden />}
      {pop && (
        <span key={pop.n} className={cn("pkm-float pointer-events-none absolute top-1 left-1/2 z-10 -translate-x-1/2 rounded-md bg-card/95 px-2 font-mono text-sm font-bold whitespace-nowrap shadow", pop.tone === "bad" ? "text-danger" : pop.tone === "good" ? "text-success" : "text-muted-foreground")}>
          {pop.text}
        </span>
      )}
      <MonSprite species={sp} size={72} className={cn("!size-11 sm:!size-[72px]", foe ? "" : "-scale-x-100", mon.fainted && "translate-y-2 transition-transform duration-500")} />
      <div className="min-w-0 flex-1 space-y-1">
        <p className="flex items-center gap-2">
          <span className="truncate text-sm font-bold sm:text-base">{speciesName(sp, lang)}</span>
          {mon.status && <span className="rounded px-1.5 py-0.5 text-xs font-bold text-white uppercase" style={{ backgroundColor: STATUS_COLOR[mon.status] ?? "#777" }}>{t(`log.st.${mon.status as "brn"}`)}</span>}
        </p>
        <HpBar hp={mon.hp} maxhp={mon.maxhp} />
        <p className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
          <span className="font-mono tabular-nums">{foe ? `${mon.hp} %` : `${mon.hp} / ${mon.maxhp}`}</span>
          <span className="hidden gap-1 sm:flex">{mon.types.map((x) => <TypeBadgeView key={x} type={x} lang={lang} className="px-1.5 text-xs" />)}</span>
        </p>
        <p className="flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
          {!foe && mon.item && <span className="hidden items-center gap-1 sm:inline-flex"><ItemIcon name={itemName(mon.item, "en")} size={16} />{itemName(mon.item, lang)}</span>}
          {mon.ability && <span className="hidden sm:inline">{abilityName(mon.ability, lang)}</span>}
          {boosts.map(([k, v]) => <span key={k} className={cn("font-mono font-semibold", v > 0 ? "text-success" : "text-danger")}>{t(`log.stat.${k as "atk"}`)} {v > 0 ? `+${v}` : v}</span>)}
        </p>
      </div>
    </Tag>
  );
}

/** One side: the Pokémon on the field as big cards, the ones waiting in reserve apart, small and dimmed. */
function SideRow({ side, foe, foeName, lang, preview, fx, acting, targeting }: { side: Snapshot["sides"][number]; foe?: boolean; foeName: string; lang: Lang; preview: boolean; fx: Fx; acting: string | null; targeting: Record<string, () => void> | null }) {
  const t = useTranslations("PokemonArena");
  const active = side.mons.filter((m) => m.active >= 0).sort((a, b) => a.active - b.active);
  const bench = side.mons.filter((m) => m.active < 0);
  const id = foe ? "p2" : "p1";
  const reserve = bench.length > 0 && (
    <div className="flex flex-wrap items-center gap-1.5 rounded-lg border border-dashed border-border bg-muted/30 px-2 py-1.5">
      <span className="mr-1 text-xs font-semibold tracking-wide text-muted-foreground uppercase">{preview ? t("team") : t("reserve")}</span>
      {bench.map((m) => {
        const sp = speciesById(m.species);
        const hidden = foe && !preview && !m.seen;
        if (hidden || !sp) {
          return <span key={m.slot} title={t("unknown")} className="grid size-8 place-items-center rounded-full bg-muted text-xs font-bold text-muted-foreground">?</span>;
        }
        const share = m.maxhp ? m.hp / m.maxhp : 0;
        return (
          <span key={m.slot} title={speciesName(sp, lang)} className={cn("flex items-center gap-1.5 rounded-md bg-card/70 py-0.5 pr-2 pl-0.5 text-xs", m.fainted ? "opacity-30 grayscale" : "opacity-75")}>
            <MonSprite species={sp} size={preview ? 44 : 28} />
            <span className="hidden max-w-24 truncate sm:inline">{speciesName(sp, lang)}</span>
            {!preview && !m.fainted && (
              <span className="h-1 w-8 overflow-hidden rounded-full bg-muted" aria-hidden>
                <span className={cn("block h-full", share > 0.5 ? "bg-success" : share > 0.2 ? "bg-warning" : "bg-danger")} style={{ width: `${share * 100}%` }} />
              </span>
            )}
          </span>
        );
      })}
    </div>
  );
  return (
    <section className="space-y-2" aria-label={foe ? foeName : t("you")}>
      <p className={cn("text-xs font-semibold tracking-wide uppercase", foe ? "text-danger" : "text-info")}>
        {foe ? foeName : t("you")}
        {active.length > 0 && <span className="ml-2 font-normal text-muted-foreground normal-case">· {t("onField")}</span>}
      </p>
      {foe && reserve}
      {active.length > 0 && <div className={cn("grid gap-2 sm:gap-3", active.length > 1 && "grid-cols-2", foe ? "sm:ml-auto sm:w-[92%]" : "sm:w-[92%]")}>{active.map((m) => <MonCard key={m.name || m.slot} mon={m} foe={foe} lang={lang} fx={fx} side={id} lit={acting === `${id}:${m.name}`} onAim={targeting?.[`${id}:${m.name}`]} />)}</div>}
      {!foe && reserve}
    </section>
  );
}

function effLabel(mult: number) {
  return mult === 0 ? "×0" : mult >= 4 ? "×4" : mult >= 2 ? "×2" : mult <= 0.25 ? "×¼" : mult < 1 ? "×½" : "";
}

const FOE_TARGETS = new Set(["normal", "any", "adjacentFoe"]);

/** The player's turn: team preview, replacements, or an attack (and its target) for each Pokémon on the field. */
function Actions({ request, snap, lang, onChoose, onActing, onTarget }: { request: ArenaRequest; snap: Snapshot; lang: Lang; onChoose: (c: string) => void; onActing: (key: string | null) => void; onTarget: (t: Record<string, () => void> | null) => void }) {
  const t = useTranslations("PokemonArena");
  const me = snap.sides[0].mons;
  const foes = snap.sides[1].mons.filter((m) => m.active >= 0 && !m.fainted).sort((a, b) => a.active - b.active);
  const doubles = snap.doubles;
  const [order, setOrder] = useState<number[]>([]);
  // Empty places on the field (a fainted Pokémon with nobody to replace it) pass their turn.
  const [parts, setParts] = useState<string[]>(() => {
    const out: string[] = [];
    while (out.length < (request.active?.length ?? 0) && !me.find((m) => m.active === out.length && !m.fainted)) out.push("pass");
    return out;
  });
  const [pendingMove, setPendingMove] = useState<number | null>(null);
  const [mega, setMega] = useState(false);

  if (request.teamPreview) {
    const size = request.maxChosenTeamSize ?? me.length;
    const leads = doubles ? 2 : 1;
    return (
      <section className="space-y-3 rounded-xl border border-border bg-card p-4">
        <p className="font-semibold">{t("previewTitle", { n: size })}</p>
        <p className="text-xs text-muted-foreground">{t("previewHint", { n: leads })}</p>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
          {me.map((m) => {
            const sp = speciesById(m.species);
            const at = order.indexOf(m.slot);
            return sp ? (
              <button key={m.slot} type="button" aria-pressed={at >= 0} onClick={() => setOrder((o) => (o.includes(m.slot) ? o.filter((x) => x !== m.slot) : o.length < size ? [...o, m.slot] : o))} className={cn("relative flex flex-col items-center rounded-lg border p-2 text-xs transition-colors", at >= 0 ? "border-info bg-info/15" : "border-border hover:border-info/50")}>
                {at >= 0 && <span className="absolute top-1 left-1 rounded bg-info px-1.5 font-mono text-xs font-bold text-white">{at < leads ? t("leadShort") : at + 1}</span>}
                <MonSprite species={sp} size={56} />
                <span className="truncate">{speciesName(sp, lang)}</span>
              </button>
            ) : null;
          })}
        </div>
        <button type="button" disabled={order.length !== size} onClick={() => onChoose(`team ${order.join("")}`)} className={cn(btn, "bg-brand text-on-brand hover:opacity-90")}>{t("confirmTeam")}</button>
      </section>
    );
  }

  const bench = me.filter((m) => m.active < 0 && !m.fainted);
  const taken = parts.map((p) => /^switch (\d)/.exec(p)?.[1]).filter(Boolean).map(Number);

  if (request.forceSwitch) {
    const need = request.forceSwitch.map((x, i) => (x ? i : -1)).filter((i) => i >= 0);
    const slot = need[parts.length];
    const finish = (list: string[]) => onChoose(request.forceSwitch!.map((x, i) => (x ? (list[need.indexOf(i)] ?? "pass") : "pass")).join(", "));
    const free = bench.filter((m) => !taken.includes(m.slot));
    if (slot === undefined || !free.length) {
      return <button type="button" onClick={() => finish(parts)} className={cn(btn, "bg-brand text-on-brand")}>{t("confirm")}</button>;
    }
    return (
      <section className="space-y-3 rounded-xl border border-border bg-card p-4">
        <p className="font-semibold">{t("replace")}</p>
        <SwitchList mons={free} lang={lang} foes={foes} onPick={(n) => { const next = [...parts, `switch ${n}`]; if (next.length >= need.length || next.length >= bench.length) finish(next); else setParts(next); }} />
      </section>
    );
  }

  const active = request.active ?? [];
  const slot = parts.length;
  const user = me.find((m) => m.active === slot);
  const data = active[slot];
  const finish = (list: string[]) => onChoose(list.join(", "));
  const push = (choice: string) => {
    const next = [...parts, choice];
    setPendingMove(null);
    setMega(false);
    // Fainted or absent Pokémon on the remaining slots pass their turn.
    let i = next.length;
    while (i < active.length && !me.find((m) => m.active === i && !m.fainted)) {
      next.push("pass");
      i++;
    }
    if (next.length >= active.length) finish(next);
    else setParts(next);
  };
  if (!user || !data) return null;
  const megaUsed = parts.some((p) => p.endsWith(" mega"));
  const sp = speciesById(user.species);
  const megaSuffix = mega && data.canMegaEvo && !megaUsed ? " mega" : "";
  const aimNow = (target: number) => {
    if (pendingMove !== null) push(`move ${pendingMove + 1} ${target}${megaSuffix}`);
  };
  const aim = (i: number, target: string | undefined) => {
    if (!doubles) return push(`move ${i + 1}${megaSuffix}`);
    const allyAlive = me.some((m) => m.active >= 0 && m.active !== slot && !m.fainted);
    if (target === "adjacentAlly") return allyAlive ? push(`move ${i + 1} ${-(1 - slot) - 1}${megaSuffix}`) : push(`move ${i + 1}${megaSuffix}`);
    if (!FOE_TARGETS.has(target ?? "")) return push(`move ${i + 1}${megaSuffix}`);
    if (foes.length === 1) return push(`move ${i + 1} ${foes[0].active + 1}${megaSuffix}`);
    setPendingMove(i);
  };

  // While an attack waits for its target, the Pokémon on the field can be clicked: foes, and the ally for support moves.
  const targets: Record<string, () => void> | null =
    pendingMove === null
      ? null
      : {
          ...Object.fromEntries(foes.map((f) => [`p2:${f.name}`, () => aimNow(f.active + 1)])),
          ...Object.fromEntries(me.filter((m) => m.active >= 0 && m.active !== slot && !m.fainted).map((a) => [`p1:${a.name}`, () => aimNow(-(a.active + 1))])),
        };
  return (
    <section className="space-y-2.5 rounded-xl border border-border bg-card p-3 sm:space-y-3 sm:p-4">
      <Bridge acting={`p1:${user.name}`} targets={targets} onActing={onActing} onTarget={onTarget} />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-semibold">{t("whatDo", { mon: sp ? speciesName(sp, lang) : "" })}</p>
        <div className="flex items-center gap-2">
          {data.canMegaEvo && !megaUsed && (
            <button type="button" aria-pressed={mega} onClick={() => setMega(!mega)} className={cn(btn, "px-3 py-1.5", mega ? "bg-brand text-on-brand" : "border border-border hover:bg-muted")}>
              <Sparkles className="size-4" aria-hidden /> {t("megaEvolve")}
            </button>
          )}
          {parts.length > 0 && (
            <button type="button" onClick={() => { setParts((cur) => { const k = cur.findIndex((x) => x !== "pass"); return k < 0 ? cur : cur.slice(0, k); }); setPendingMove(null); }} className={cn(btn, "px-3 py-1.5 text-muted-foreground hover:text-foreground")}>{t("undo")}</button>
          )}
        </div>
      </div>

      {pendingMove !== null ? (
        <div className="space-y-2">
          <p className="text-sm">{t("pickTarget", { move: moveName(data.moves[pendingMove].id, lang) })} <span className="text-muted-foreground">{t("pickTargetHint")}</span></p>
          <div className="flex flex-wrap gap-2">
            {foes.map((f) => {
              const fsp = speciesById(f.species);
              return (
                <button key={f.slot} type="button" onClick={() => push(`move ${pendingMove + 1} ${f.active + 1}${megaSuffix}`)} className={cn(btn, "border border-danger/40 hover:bg-danger/10")}>
                  {fsp && <MonSprite species={fsp} size={32} />} {fsp ? speciesName(fsp, lang) : ""}
                </button>
              );
            })}
            {me.filter((m) => m.active >= 0 && m.active !== slot && !m.fainted).map((a) => {
              const asp = speciesById(a.species);
              return (
                <button key={a.slot} type="button" onClick={() => push(`move ${pendingMove + 1} ${-(a.active + 1)}${megaSuffix}`)} className={cn(btn, "border border-border text-muted-foreground hover:bg-muted")}>
                  {asp && <MonSprite species={asp} size={32} />} {t("ally")}
                </button>
              );
            })}
            <button type="button" onClick={() => setPendingMove(null)} className={cn(btn, "text-muted-foreground hover:text-foreground")}>{t("back")}</button>
          </div>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-2">
            {data.moves.map((m, i) => {
              const mv = MOVES[m.id];
              const color = TYPE_COLOR[(mv?.type ?? "Normal") as PType] ?? "#777";
              const mults = mv && mv.cat !== "Status" ? foes.map((f) => effectiveness(mv.type, f.types)) : [];
              const best = mults.length ? Math.max(...mults) : 1;
              const disabled = !!m.disabled || m.pp === 0;
              return (
                <button key={m.id} type="button" disabled={disabled} onClick={() => aim(i, m.target)} aria-describedby={`mv-${m.id}`} className="group relative flex min-w-0 items-center gap-2 rounded-lg border-2 bg-background px-2.5 py-1.5 text-left sm:py-2 transition-colors hover:bg-muted disabled:opacity-40 sm:gap-3 sm:px-3" style={{ borderColor: color }}>
                  {mv && <MoveTip id={m.id} lang={lang} />}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{moveName(m.id, lang)}</span>
                    <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
                      {mv && <TypeBadgeView type={mv.type} lang={lang} className="px-1.5 text-xs" />}
                      {mv?.bp ? <span>{t("power", { n: mv.bp })}</span> : mv ? <span>{t("statusMove")}</span> : null}
                      {m.maxpp ? <span className="font-mono tabular-nums">{m.pp}/{m.maxpp} PP</span> : null}
                    </span>
                  </span>
                  {effLabel(best) && <span className={cn("rounded-md px-1.5 py-0.5 font-mono text-xs font-bold", best >= 2 ? "bg-success/20 text-success" : "bg-danger/15 text-danger")} title={t("vsFoes")}>{effLabel(best)}</span>}
                </button>
              );
            })}
          </div>
          {!data.trapped && bench.filter((m) => !taken.includes(m.slot)).length > 0 && (
            <div className="space-y-1.5 border-t border-border pt-2 text-sm">
              <p className="flex items-center gap-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase"><ArrowLeftRight className="size-4" aria-hidden /> {t("switchOut")}</p>
              <SwitchList mons={bench.filter((m) => !taken.includes(m.slot))} lang={lang} foes={foes} onPick={(n) => push(`switch ${n}`)} />
            </div>
          )}
        </>
      )}
    </section>
  );
}

/** Tells the battle screen whose turn it is and which Pokémon can be clicked as a target (renders nothing). */
function Bridge({ acting, targets, onActing, onTarget }: { acting: string; targets: Record<string, () => void> | null; onActing: (k: string | null) => void; onTarget: (t: Record<string, () => void> | null) => void }) {
  const keys = targets ? Object.keys(targets).join("|") : "";
  const call = useEffectEvent((k: string) => targets?.[k]?.());
  useEffect(() => {
    onActing(acting);
    return () => onActing(null);
  }, [acting, onActing]);
  useEffect(() => {
    if (!keys) return onTarget(null);
    onTarget(Object.fromEntries(keys.split("|").map((k) => [k, () => call(k)])));
    return () => onTarget(null);
  }, [keys, onTarget]);
  return null;
}

/** The attack's details, shown when the button is hovered or focused: category, power, accuracy, priority, effect. */
function MoveTip({ id, lang }: { id: string; lang: Lang }) {
  const t = useTranslations("PokemonArena");
  const mv = MOVES[id];
  if (!mv) return null;
  return (
    <span id={`mv-${id}`} role="tooltip" className="pointer-events-none absolute bottom-full left-0 z-20 mb-2 hidden w-72 max-w-[80vw] space-y-1.5 rounded-lg border border-border bg-popover p-3 text-xs font-normal text-popover-foreground shadow-xl group-hover:block group-focus-visible:block">
      <span className="flex items-center gap-2">
        <TypeBadgeView type={mv.type} lang={lang} />
        <span className="font-semibold">{t(`cat.${mv.cat}`)}</span>
        {mv.spread && <span className="text-muted-foreground">{t("spread")}</span>}
      </span>
      <span className="grid grid-cols-3 gap-1 font-mono tabular-nums">
        <span>{t("tipPower")} <b>{mv.bp || "–"}</b></span>
        <span>{t("tipAcc")} <b>{mv.acc ? `${mv.acc} %` : "–"}</b></span>
        <span>{t("tipPrio")} <b>{mv.prio > 0 ? `+${mv.prio}` : mv.prio}</b></span>
      </span>
      {descText(mv, lang) && <span className="block leading-snug text-muted-foreground">{descText(mv, lang)}</span>}
    </span>
  );
}

/** Bench Pokémon to send in, with how their types fare against the foes on the field. */
function SwitchList({ mons, foes, lang, onPick }: { mons: MonView[]; foes: MonView[]; lang: Lang; onPick: (slot: number) => void }) {
  const t = useTranslations("PokemonArena");
  return (
    <div className="flex flex-wrap gap-2">
      {mons.map((m) => {
        const sp = speciesById(m.species);
        if (!sp) return null;
        const threat = Math.max(1, ...foes.flatMap((f) => f.types.map((ty) => effectiveness(ty, m.types))));
        return (
          <button key={m.slot} type="button" onClick={() => onPick(m.slot)} className={cn(btn, "border border-border px-2 py-1.5 hover:bg-muted")} title={threat >= 2 ? t("weakTo") : undefined}>
            <MonSprite species={sp} size={36} />
            <span className="text-left">
              <span className="block">{speciesName(sp, lang)}</span>
              <span className="block font-mono text-xs text-muted-foreground tabular-nums">{Math.round((100 * m.hp) / m.maxhp)} %{threat >= 2 && <Shield className="ml-1 inline size-3 text-danger" aria-label={t("weakTo")} />}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}

function Log({ entries }: { entries: LogEntry[] }) {
  const t = useTranslations("PokemonArena");
  const list = useRef<HTMLOListElement>(null);
  // On a phone the log is folded under the battle (its last line shows), so the field stays in view.
  const [open, setOpen] = useState(false);
  // Only the log's own box scrolls to the newest line: scrollIntoView would also scroll the page away from the field.
  useEffect(() => {
    const el = list.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [entries.length, open]);
  const last = [...entries].reverse().find((e) => e.kind !== "turn");
  return (
    <aside className="flex max-h-[36rem] flex-col rounded-xl border border-border bg-card lg:sticky lg:top-[calc(var(--header-h)+1rem)]" aria-label={t("log.title")}>
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex items-center gap-2 border-b border-border px-4 py-2 text-left text-sm font-semibold lg:pointer-events-none">
        <span className="shrink-0">{t("log.title")}</span>
        {!open && last && <span className="min-w-0 flex-1 truncate text-xs font-normal text-muted-foreground lg:hidden">{last.text}</span>}
        <ChevronDown className={cn("ml-auto size-4 shrink-0 transition-transform lg:hidden", open && "rotate-180")} aria-hidden />
      </button>
      <ol ref={list} className={cn("max-h-72 flex-1 space-y-0.5 overflow-y-auto px-4 py-2 text-[13px] leading-5 lg:block lg:max-h-none", !open && "hidden")} aria-live="polite">
        {entries.map((e, i) => (
          <li
            key={i}
            className={cn(
              e.kind === "turn" && "mt-2 border-t border-border pt-2 font-mono text-xs font-bold text-muted-foreground uppercase",
              e.kind === "move" && "font-semibold",
              e.kind === "ko" && "font-bold text-danger",
              e.kind === "end" && "mt-2 font-bold text-brand-text",
              e.side === "p2" && e.kind === "move" && "text-danger/90",
              e.side === "p1" && e.kind === "move" && "text-info",
              (e.kind === "info" || e.kind === "good" || e.kind === "bad") && "text-muted-foreground",
            )}
          >
            {e.text}
          </li>
        ))}
      </ol>
    </aside>
  );
}
