"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import dynamic from "next/dynamic";
import { createPortal } from "react-dom";
import { useLocale, useTranslations } from "next-intl";
import { ArrowLeftRight, Ban, Check, ChevronDown, ChevronLeft, Hammer, Lock, Mars, Pencil, Plus, RefreshCw, Save, Search, Shirt, Sparkles, SquareUser, Swords, Venus } from "lucide-react";
import { cn } from "@/lib/utils";
import { PageBand } from "@/components/common/page-band";
import { CopyButton } from "@/components/common/copy-button";
import { toast } from "@/components/common/toaster";
import { Link, useRouter } from "@/i18n/navigation";
import { className as classLabel, itemName, type Catalog } from "../catalog-lite";
import { blankDraft, browse, changeClass, EFFORT, elementOf, elementsOf, freshDraft, inFight, nextDraft, place, presetOf, openedAs, PLACES, pointsOf, readDraft, remove, started, tally, toggleKeep, toMage, typed, wear, weighed, withClass, type Draft } from "../forge";
import { ban, bannedOf } from "../forge-picks";
import { HISTORY_KEY, readSearches, reopened, searchOf, storeSearches, withSearches, type Search as Past } from "../history";
import { noFilters, type ItemFilters } from "../item-search";
import { conditionText, lockIssues } from "../locks";
import { dracoKind, dracosFor, applyRune, canRune } from "../mage";
import { canExo, computeBuild, decodeBuild, encodeBuild, itemIcon, parseItemList, PERCENT_KEYS, SLOT_IDS, withExo, type Build, type Item, type SlotId } from "../model";
import { PASSIVE_RULES, passiveKind, passivesFor, stacksOf } from "../passives";
import { scoreStats, solve, survivability, type SolvedBuild } from "../solver";
import { ClassFigure } from "./class-figure";
import { CharacterStage, SheetPassives, SheetStats, SheetTotals } from "./character-sheet";
import { Block, EL_NAME, ForgeElements, ForgeFine, ForgeGoals, ForgePoints, ForgeStart, Stepper } from "./forge-goals";
import { AvoidBox, KeepBox } from "./forge-keep";
import { DRACO_COLOR, ForgeOptions } from "./forge-options";
import { ForgeHistory } from "./forge-history";
import { ForgeProposals as Proposals } from "./forge-proposals";
import { GearList } from "./gear-list";
import { ItemPicker } from "./item-picker";
import { ItemTips } from "./item-tip";
import { ModePicker } from "./mode-ui";
import { newId, sendTrial, TRIAL, useBuilds } from "./my-data";
import { PieceSheet } from "./piece-sheet";
import { shareLink } from "./share-link";
import { StatIcon } from "./stat-icon";
import { ClassChip, ClassPicker, SegmentedButtons } from "./ui";
import { useCatalog } from "./use-catalog";

/** The spells and their damage weigh: they come when the player asks for them. */
const SpellPicker = dynamic(() => import("./spell-picker").then((m) => m.SpellPicker), { ssr: false, loading: () => <div className="h-96 animate-pulse rounded-xl bg-muted" /> });

type Lang = "fr" | "en";
/** The three parts of a build, as in the game. */
type Part = "gear" | "stats" | "spells";
/** One step at a time: the character, the way to play, then the build. A computer shows the first two together, then the build with the choices beside it. */
type View = "who" | "how" | "result";
const KEY = "1diff:dofus:forge";

/** A part most players leave closed: its title says what is inside. */
function Fold({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  const colon = useLocale() === "en" ? ": " : " : ";
  return (
    <details className="group rounded-xl border border-dashed border-border open:border-solid">
      <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-3 py-2 text-[15px] leading-snug sm:px-4 [&::-webkit-details-marker]:hidden">
        <span className="min-w-0"><span className="font-semibold">{title}</span>{hint && <span className="text-muted-foreground">{colon}{hint}</span>}</span>
        <ChevronDown className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" aria-hidden />
      </summary>
      <div className="space-y-3 px-2 pb-2 sm:px-3 sm:pb-3">{children}</div>
    </details>
  );
}

/** The build of a draft, with its points and the effects of what it wears. */
function builtOf(draft: Draft, cat: Catalog | null): Build {
  const cls = cat?.classBySlug.get(draft.build.cls);
  const items = cat ? Object.values(draft.build.slots).flatMap((id) => cat.itemById.get(id as number) ?? []) : [];
  return { ...draft.build, points: !cls && !items.length ? { vit: 0, wis: 0, str: 0, int: 0, cha: 0, agi: 0 } : pointsOf(draft, cls), passives: passivesFor(items, draft.options.passives) };
}
/** A build about to leave the screen without having been saved as it is: it goes to "Mes recherches". Null when nothing would be lost. */
function unsaved(draft: Draft, saved: Build[], cat: Catalog): Past | null {
  if (!Object.keys(draft.build.slots).length) return null;
  const b = builtOf(draft, cat);
  const code = (x: Build) => encodeBuild({ ...x, name: "", note: "" });
  if (saved.some((s) => s.id === b.id && code(s) === code(b))) return null;
  return searchOf(b, draft.objectives, tally(draft.objectives, computeBuild(b, cat.itemById, cat.setById, cat.classBySlug.get(b.cls)).stats), new Date().toISOString(), true);
}
const addSearch = (s: Past) => (l: Past[]) => storeSearches(withSearches(l, [s]), (x) => localStorage.setItem(HISTORY_KEY, x));

/** La Forge: one screen to make a build. The player places what they want, says what the build must reach, and the search fills the rest. */
export function ForgeUi() {
  const t = useTranslations("Dofus");
  const lang = useLocale() as Lang;
  const cat = useCatalog();
  const router = useRouter();
  const [saved, updateSaved, savedReady] = useBuilds();
  const [draft, setDraft] = useState<Draft>(() => freshDraft("pending"));
  const [ready, setReady] = useState(false);
  const [view, setView] = useState<View>("who");
  const [part, setPart] = useState<Part>("gear");
  /** The place whose items are being searched ("any": every place), or whose piece is open. */
  const [picking, setPicking] = useState<SlotId | "any" | null>(null);
  const [piece, setPiece] = useState<SlotId | null>(null);
  const [classOpen, setClassOpen] = useState(false);
  const [filters, setFilters] = useState<ItemFilters>(() => noFilters());
  const [results, setResults] = useState<SolvedBuild[]>([]);
  const [progress, setProgress] = useState<number | null>(null);
  /** Places emptied by an exclusion: the list says so until something fills them. */
  const [excluded, setExcluded] = useState<SlotId[]>([]);
  const [past, setPast] = useState<Past[]>([]);
  const [listText, setListText] = useState("");
  const [unknown, setUnknown] = useState<string[]>([]);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const loaded = useRef(false);

  // A search left running when the player went to another page stops with it.
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    setProgress(null);
  }, []);

  // Opens what the address asks for (a shared build, a saved one, an item, a class), or the work in progress. The page stays alive when the player goes elsewhere: a new address is read when they come back.
  useEffect(() => {
    if (!cat || !savedReady) return;
    const p = new URLSearchParams(window.location.search);
    const share = p.get("partage");
    // A short link we do not know (mistyped, or its account is gone).
    if (p.has("lien")) toast(t("linkUnknown"));
    const mine = p.get("b");
    const found = mine ? saved.find((s) => s.id === mine) : undefined;
    // Saved on another device: the account's list comes a moment after the browser's, this runs again when it does.
    const waiting = !share && mine && !found;
    const start = loaded.current ? null : (readDraft(localStorage.getItem(KEY), newId()) ?? freshDraft(newId()));
    const shared = share ? decodeBuild(share, newId()) : null;
    const opened = shared ?? found;
    const item = cat.itemById.get(Number(p.get("add")));
    const cls = p.get("classe") ?? "";
    const known = cat.classBySlug.has(cls);
    const toSpells = p.get("voir") === "sorts";
    // "Nouveau build" from another page: the one in progress is put away first.
    if (p.has("nouveau")) {
      const held = readDraft(localStorage.getItem(KEY), newId()) ?? freshDraft(newId());
      const lost = unsaved(held, saved, cat);
      const list = readSearches(localStorage.getItem(HISTORY_KEY));
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setPast(lost ? addSearch(lost)(list) : list);
      if (lost) toast(t("newBuildKept"));
      setDraft(blankDraft(held, newId()));
      setResults([]);
      setExcluded([]);
      setPart("gear");
      setView("who");
      loaded.current = true;
      setReady(true);
      window.history.replaceState(null, "", window.location.pathname);
      return;
    }
    if (loaded.current && !opened && !item && !known) {
      if (p.has("lien")) window.history.replaceState(null, "", window.location.pathname);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (toSpells) { setPart("spells"); setView("result"); if (!waiting) window.history.replaceState(null, "", window.location.pathname); }
      return;
    }
    const first = start && !opened && !item && !known ? start : null;
    setView(opened || (first && Object.keys(first.build.slots).length > first.kept.length) ? "result" : known || first?.build.cls ? "how" : "who");
    setDraft((cur) => {
      let d = start ?? cur;
      if (opened) d = openedAs(d, opened, cat.classBySlug.get(opened.cls));
      if (known) d = Object.keys(d.build.slots).length && d.build.cls !== cls ? withClass(nextDraft(d, newId()), cls) : { ...d, build: { ...d.build, cls } };
      if (item) d = place(d, item) ?? d;
      return withClass(d, d.build.cls);
    });
    if (toSpells) { setPart("spells"); setView("result"); }
    if (!loaded.current) setPast(readSearches(localStorage.getItem(HISTORY_KEY)));
    loaded.current = true;
    setReady(true);
    if (opened) setResults([]);
    if (!waiting && p.size) window.history.replaceState(null, "", window.location.pathname);
  }, [cat, savedReady, saved, t]);
  useEffect(() => {
    if (ready) localStorage.setItem(KEY, JSON.stringify(draft));
  }, [draft, ready]);

  const cls = cat?.classBySlug.get(draft.build.cls);
  const build = useMemo(() => builtOf(draft, cat), [cat, draft]);
  const result = useMemo(() => (cat ? computeBuild(build, cat.itemById, cat.setById, cls) : null), [cat, build, cls]);
  const kept = useMemo(() => new Set(draft.kept), [draft.kept]);
  const locked = useMemo(() => Object.fromEntries(draft.kept.map((s) => [s, draft.build.slots[s]])) as Build["slots"], [draft.kept, draft.build.slots]);
  const issues = useMemo(() => (cat ? lockIssues({ level: build.level, cls, points: build.points, scrolls: build.scrolls, locked, objectives: draft.objectives }, cat.itemById) : []), [cat, build, cls, locked, draft.objectives]);
  const closePiece = useCallback(() => setPiece(null), []);
  const closePicker = useCallback(() => setPicking(null), []);

  const band = (actions?: ReactNode) => <PageBand tone="dofus" title={t("solverTitle")} className="py-3 sm:py-4" actions={actions} />;
  if (!cat || !result || !ready) return <>{band()}<p className="animate-pulse text-muted-foreground">{t("loading")}</p></>;

  const patch = (p: Partial<Draft>) => setDraft((d) => ({ ...d, ...p }));
  const patchBuild = (p: Partial<Build>) => setDraft((d) => ({ ...d, build: { ...d.build, ...p } }));
  const statName = (k: string) => t(`stat.${k}` as "stat.ap");
  const worn = Object.keys(build.slots).length;
  const full = draft.kept.length >= PLACES;
  const running = progress !== null;
  /** Before a build: the choices take the whole width. */
  const setup = view !== "result";
  const { list, at } = browse(results, draft);
  const unmet = scoreStats(result.stats, draft.objectives).unmet;
  const have = (k: string) => (k === "surv" ? survivability(result.stats) : (result.stats[k] ?? 0));
  const met = tally(draft.objectives, result.stats);
  /** A goal is missed only once a build stands there: a search ran, or every place is filled. */
  const tried = results.length > 0 || worn > draft.kept.length || full;
  const unit = (k: string) => (PERCENT_KEYS.has(k) ? " %" : "");
  /** A figure of the build: "12 + 1 in a fight" when a worn Dofus adds to the gear. */
  const figure = (k: string) => {
    const extra = inFight(result.stats, result.gear, k);
    return extra ? t("inFight", { gear: extra[0], n: extra[1] }) : `${have(k).toLocaleString(lang)}${unit(k)}`;
  };
  const goalsText = draft.objectives.map((o) => (o.mode === "atLeast" ? `${o.value}${unit(o.stat)} ${statName(o.stat)}` : statName(o.stat))).join(", ");
  const { mage } = draft.options;
  /** Everything is kept: what is left to search is the magecraft, unless the settings forbid it all. */
  const canMage = mage.transcend || mage.over || mage.dracoAttack || mage.dracoIvory || mage.exo.ap || mage.exo.mp || mage.exo.range;
  const blocked = !cls || (full && !canMage) || draft.objectives.length === 0 || issues.length > 0;
  /** Moves to another step on a phone, from its top. */
  const go = (v: View) => {
    setView(v);
    requestAnimationFrame(() => { if (!window.matchMedia("(min-width: 1024px)").matches) root.current?.scrollIntoView({ block: "start" }); });
  };
  const slotName = (s: SlotId) => (s === "pet" || s === "mount" ? t("petOrMount") : t(`slots.${s}` as "slots.amulet"));

  const run = () => {
    if (running || blocked) return;
    const [gens, pop] = EFFORT[draft.effort];
    const { passives } = draft.options;
    const stacks = Object.fromEntries(Object.keys(PASSIVE_RULES).flatMap((id) => { const it = cat.itemById.get(Number(id)); const n = it && passives[passiveKind(it)] ? stacksOf(it.i, passives.stacks) : 0; return n ? [[id, n]] : []; }));
    const from = full ? toMage(build) : build;
    const it = solve({
      level: build.level, roll: build.roll, scrolls: build.scrolls, cls, points: build.points, locked, exo: from.exo, rune: from.rune, draco: from.draco, hand: from.hand, mage: draft.options.mage, passives: stacks,
      banned: bannedOf(draft, cat.items), objectives: weighed(draft.objectives), items: cat.items, byId: cat.itemById, setsById: cat.setById, generations: gens, population: pop, seed: Date.now() % 100000,
    });
    setProgress(0);
    const tick = () => {
      const t0 = performance.now();
      for (;;) {
        const r = it.next();
        if (r.done) {
          timer.current = null;
          setProgress(null);
          setResults(r.value);
          setExcluded([]);
          setPart("gear");
          const found = r.value[0];
          if (found) {
            setDraft((d) => ({ ...d, build: wear(d.build, found) }));
            const now = new Date().toISOString();
            // What the player had made is about to be replaced: it stays in the history too.
            const own = at < 0 && (full || worn > draft.kept.length) ? [searchOf(build, draft.objectives, tally(draft.objectives, result.stats), now, true)] : [];
            setPast((l) => storeSearches(withSearches(l, [searchOf(wear(build, found), draft.objectives, tally(draft.objectives, found.stats), now), ...own]), (x) => localStorage.setItem(HISTORY_KEY, x)));
          }
          go("result");
          requestAnimationFrame(() => { if (window.matchMedia("(min-width: 1024px)").matches) stage.current?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "nearest" }); });
          return;
        }
        setProgress(r.value.gen / r.value.of);
        if (performance.now() - t0 > 28) break;
      }
      timer.current = setTimeout(tick, 0);
    };
    timer.current = setTimeout(tick, 0);
  };
  const show = (i: number) => { const r = list[(i + list.length) % list.length]; if (r) setDraft((d) => ({ ...d, build: wear(d.build, r) })); };

  const pick = (id: number) => {
    const item = cat.itemById.get(id);
    if (!item || !picking) return;
    const next = place(draft, item, picking === "any" ? undefined : picking);
    if (!next) return toast(t("lockFull"));
    setDraft(next);
    setPicking(null);
  };
  const openPicker = (s: SlotId | "any") => {
    setPiece(null);
    // A level range left alone follows the character's level. A name looked for on another place is forgotten.
    setFilters((f) => ({ ...f, q: "", type: null, ...(f.min === 1 ? { max: s === "any" ? 200 : build.level } : {}) }));
    setPicking(s);
  };
  const onTile = (s: SlotId) => (build.slots[s] != null ? setPiece(s) : openPicker(s));
  /** A choice made by hand on a piece: it is kept from then on. */
  const craft = (s: SlotId, p: (b: Build) => Partial<Build>) => setDraft((d) => ({ ...d, build: { ...d.build, ...p(d.build) }, kept: d.kept.includes(s) ? d.kept : [...d.kept, s] }));
  const put = <T,>(m: Partial<Record<SlotId, T>> | undefined, s: SlotId, v: T | null) => { const n = { ...m }; if (v == null) delete n[s]; else n[s] = v; return n; };

  /** What a build left without a name is called: its class and element, readable among the others. */
  const autoName = cls ? `${classLabel(cls, lang)} ${t(EL_NAME[elementOf(draft)])}` : t("untitled");
  const save = () => {
    const id = build.id === "pending" ? newId() : build.id;
    const next: Build = { ...build, id, name: build.name.trim() || autoName, at: new Date().toISOString() };
    delete next.craft;
    patchBuild({ id });
    // The workshop may have moved on since this screen opened the build: its latest counts are the ones to keep.
    updateSaved((cur) => {
      const craft = cur.find((x) => x.id === id)?.craft;
      return [craft ? { ...next, craft } : next, ...cur.filter((x) => x.id !== id)].slice(0, 60);
    });
    toast(t("savedInBuildsToast"));
    return next;
  };
  /** To the Poutch as it is, without saving it: only the Save button adds a build to the list. */
  const tryIt = () => router.push(`/dofus/poutch?b=${sendTrial({ ...build, name: build.name.trim() || autoName }) ? TRIAL : save().id}`);
  const keepPast = (l: Past[]) => setPast(storeSearches(l, (x) => localStorage.setItem(HISTORY_KEY, x)));
  /** Drops a search under way. */
  const stop = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    setProgress(null);
  };
  const pickClass = (v: string) => {
    setClassOpen(false);
    go("who");
    if (v === build.cls) return;
    // A search under way was for the old class.
    stop();
    if (cls && worn > draft.kept.length) toast(t(draft.kept.length ? "classChangedKept" : "classChanged"));
    setResults([]);
    setExcluded([]);
    setDraft((d) => changeClass(d, v, newId()));
  };
  const fresh = () => {
    const before = { draft, results, view, part };
    const lost = unsaved(draft, saved, cat);
    stop();
    if (lost) setPast(addSearch(lost));
    setDraft((d) => blankDraft(d, newId()));
    setResults([]);
    setExcluded([]);
    setPart("gear");
    setClassOpen(false);
    setView("who");
    requestAnimationFrame(() => window.scrollTo({ top: 0 }));
    // One touch brings back what was on the screen, saved or not.
    toast(t(lost ? "newBuildKept" : "newBuildDone"), { label: t("undo"), run: () => { stop(); setDraft(before.draft); setResults(before.results); setPart(before.part); setView(before.view); } }, "forge-new");
  };
  const importList = () => {
    const r = parseItemList(listText, cat.items);
    setDraft((d) => (Object.entries(r.slots) as [SlotId, number][]).reduce((a, [s, id]) => place(a, cat.itemById.get(id)!, s) ?? a, d));
    setUnknown(r.unknown);
    toast(t("listDone", { n: Object.keys(r.slots).length }));
  };

  const open = piece && build.slots[piece] != null ? cat.itemById.get(build.slots[piece] as number) : undefined;
  // Only the choices the item can really take: the sheet and the totals ignore the others.
  const crafted = SLOT_IDS.flatMap((s) => {
    const it: Item | undefined = build.slots[s] == null ? undefined : cat.itemById.get(build.slots[s] as number);
    if (!it) return [];
    const exo = build.exo?.[s] && canExo(it, build.exo[s]!) ? build.exo[s] : undefined;
    const rune = !exo && build.rune?.[s] && canRune(it, it.f, build.rune[s]!) ? build.rune[s] : undefined;
    const draco = build.draco?.[s] && dracosFor(it, rune ? applyRune(it.f, rune) : it.f).includes(build.draco[s]!) ? build.draco[s] : undefined;
    return [{ s, exo, rune, draco, hand: build.hand?.[s] }];
  });
  const gems = Object.fromEntries(crafted.flatMap(({ s, draco }) => (draco ? [[s, DRACO_COLOR[dracoKind(draco)]]] : []))) as Partial<Record<SlotId, string>>;
  const uses = [["usesExo", crafted.filter((c) => c.exo).length], ["usesDraco", crafted.filter((c) => c.draco).length], ["usesTranscend", crafted.filter((c) => c.rune?.[0] === "t").length], ["usesOver", crafted.filter((c) => c.rune?.[0] === "o").length], ["usesHand", crafted.filter((c) => c.hand).length]] as const;
  const sex = build.sex ?? "m";

  const start = presetOf(draft);
  const again = at >= 0 || worn > draft.kept.length;
  const main = (
    <button type="button" onClick={run} disabled={running || blocked} className="btn-press relative flex h-13 w-full items-center justify-center gap-2 overflow-hidden bg-brand px-3 text-base font-bold text-on-brand disabled:opacity-60">
      {running ? (
        <>
          <span aria-hidden className="absolute inset-y-0 left-0 bg-white/25 transition-[width] duration-150" style={{ width: `${Math.round(progress * 100)}%` }} />
          <span className="relative whitespace-nowrap" aria-live="polite">{progress >= 1 ? t("finishing") : `${t("running")} ${Math.round(progress * 100)} %`}</span>
        </>
      ) : full ? <><Hammer className="size-5 shrink-0" aria-hidden />{t("forgeMage")}</> : again ? <><RefreshCw className="size-5 shrink-0" aria-hidden />{draft.kept.length ? t("forgeAgain") : t("rerun")}</> : <><Hammer className="size-5 shrink-0" aria-hidden />{t("forgeFind")}</>}
    </button>
  );
  const nameField = (
    <label className="block space-y-1">
      <span className="text-sm font-semibold">{t("buildName")}</span>
      <input value={build.name} onChange={(e) => patchBuild({ name: e.target.value.slice(0, 60) })} placeholder={autoName} className="h-11 w-full rounded-lg border border-border bg-background px-3 text-base" />
    </label>
  );
  /** Why the button waits, when it does. */
  const why = !cls ? t("forgeNeedClass") : draft.objectives.length === 0 ? t("goalNone") : full && !canMage ? t("forgeMageOff") : null;
  const second = "flex h-12 min-w-0 items-center justify-center gap-1.5 rounded-lg border border-border bg-card px-2 text-sm font-semibold hover:border-info/60 disabled:opacity-50";
  /** Phones: the actions stay within reach of the thumb, above the site's bar, until the page reaches their place. */
  const bar = "tall:sticky bottom-[calc(4rem+env(safe-area-inset-bottom))] z-20 -mx-4 space-y-1 bg-background px-4 py-2 lg:backdrop-blur-md";
  const mini = "flex h-13 w-18 shrink-0 flex-col items-center justify-center gap-0.5 rounded-lg border border-border bg-card text-xs font-semibold hover:border-info/60";
  const more = (
    <>
      <button type="button" onClick={() => router.push(`/dofus/comparer?a=${save().id}`)} disabled={!worn} className={second}><ArrowLeftRight className="size-4" aria-hidden />{t("cmpDo")}</button>
      <button type="button" onClick={() => router.push(`/dofus/atelier?b=${save().id}`)} disabled={!worn} className={second}><Hammer className="size-4" aria-hidden />{t("craftDo")}</button>
      <CopyButton text={() => shareLink(build, lang)} label={t("share")} done={t("shareDone")} className="col-span-2 h-11 justify-center px-3 text-sm" />
    </>
  );
  const stepOn = { who: 1, how: draft.kept.length ? 3 : 2, result: 3 }[view];
  const keepLine = (
    <div className="flex flex-wrap items-center gap-x-3 text-sm text-muted-foreground">
      <p className="mr-auto">{full ? t("forgeMageState") : t(again ? "forgeState" : "forgeStateFirst", { kept: draft.kept.length, left: PLACES - draft.kept.length })}</p>
      {draft.kept.length > 0 && <button type="button" onClick={() => patch({ kept: [] })} className="min-h-9 underline underline-offset-2">{t("keepNone")}</button>}
      {worn > draft.kept.length && <button type="button" onClick={() => patch({ kept: SLOT_IDS.filter((s) => build.slots[s] != null) })} className="min-h-9 underline underline-offset-2">{t("keepAll")}</button>}
    </div>
  );
  const adder = (
    <button type="button" onClick={() => openPicker("any")} className="flex h-12 w-full items-center gap-2.5 rounded-lg border border-border bg-background px-3 text-left text-muted-foreground hover:border-info/60">
      <Search className="size-4 shrink-0" aria-hidden /><span className="truncate">{t("forgeAdd")}</span>
    </button>
  );

  /** In the page's title, always in sight on arrival. Nothing to start again on an empty screen. */
  const top = started(draft) && (
    <>
      {!setup && worn > 0 && <button type="button" onClick={save} className="hidden h-11 items-center gap-1.5 rounded-lg border border-border bg-card px-3.5 text-sm font-semibold hover:border-info/60 lg:max-xl:flex"><Save className="size-4 shrink-0" aria-hidden />{t("save")}</button>}
      <button type="button" onClick={fresh} className="flex h-11 items-center gap-1.5 rounded-lg border border-brand bg-card px-3.5 text-[15px] font-bold whitespace-nowrap hover:bg-brand/15 sm:px-4"><Plus className="size-5 shrink-0 text-brand" aria-hidden />{t("newBuild")}</button>
    </>
  );
  /** What the build is worth: beside the gear on a computer, and a part of its own. */
  const sheet = (
    <>
        {nameField}
        <div className="grid grid-cols-2 gap-2">
          <button type="button" onClick={save} disabled={!worn} className={second}><Save className="size-4 shrink-0" aria-hidden />{t("save")}</button>
          <button type="button" onClick={tryIt} disabled={!worn} className={second}><Swords className="size-4 shrink-0" aria-hidden /><span className="truncate">{t("poutchTest")}</span></button>
          {more}
        </div>
        {worn === 0 && <p className="hidden rounded-xl border border-dashed border-border p-4 text-sm text-muted-foreground xl:block">{t("forgeEmpty")}</p>}
        <div className="space-y-4 rounded-xl border border-border bg-card p-3 sm:p-4">
          <div className={cn(part === "gear" && "hidden xl:block")}><SheetTotals stats={result.stats} gear={result.gear} /></div>
          <SheetStats stats={result.stats} />
        </div>
        {result.sets.some((s) => s.count >= 2) && (
          <section aria-label={t("setBonuses")} className="rounded-xl border border-border bg-card p-4">
            <h3 className="mb-2 text-base font-bold">{t("setBonuses")}</h3>
            <ul className="space-y-1 text-sm">
              {result.sets.filter((s) => s.count >= 2).map((s) => {
                const set = cat.setById.get(s.id);
                return <li key={s.id}><Link href={`/dofus/encyclopedie/panoplies/${s.id}`} className="font-medium underline-offset-2 hover:underline">{set ? itemName(set, lang) : s.id}</Link> <span className="text-muted-foreground">({t("pieces", { n: s.count })})</span></li>;
              })}
            </ul>
          </section>
        )}
        {([
          ["playMode.title", <ModePicker key="m" mode={build.mode} stats={result.stats} onChange={(mode) => patchBuild({ mode })} />],
          ["passives", <SheetPassives key="p" build={build} cat={cat} />],
        ] as const).map(([title, body]) => (
          <details key={title} className="group rounded-xl border border-border bg-card px-4">
            <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between font-semibold">{t(title)}<ChevronDown className="size-4 text-muted-foreground transition-transform group-open:rotate-180" aria-hidden /></summary>
            <div className="pb-4">{body}</div>
          </details>
        ))}
    </>
  );

  return (
    <ItemTips cat={cat} build={build}>
    {band(top)}
    <div ref={root} className="grid scroll-mt-20 items-start gap-3 [--band-accent:var(--info)] lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-5 xl:grid-cols-[340px_minmax(0,1fr)_330px] min-[1400px]:-mx-10 min-[1400px]:grid-cols-[370px_minmax(0,1fr)_370px]">
      <div className="space-y-3 lg:hidden">
        <div className="grid grid-cols-3 gap-1.5" aria-hidden>{[1, 2, 3].map((n) => <span key={n} data-motion="1" className={cn("h-1.5 rounded-full", n <= stepOn ? "bg-info" : "bg-muted")} />)}</div>
        {view === "who" ? <p className="text-sm text-muted-foreground">{t("forgeStep", { n: 1 })}</p> : (
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              {view === "result" ? <h2 className="text-xl leading-tight font-bold">{t("forgeYours")}</h2> : <p className="text-sm text-muted-foreground">{t("forgeStep", { n: 2 })}</p>}
              <p className={cn("truncate text-sm", view === "how" ? "font-semibold" : "text-muted-foreground")}>{cls ? classLabel(cls, lang) : t("anyClass")}, {t("lvl", { n: build.level })}</p>
            </div>
            <button type="button" onClick={() => go(view === "result" ? "how" : "who")} className="flex h-10 shrink-0 items-center gap-1.5 rounded-lg border border-border px-3 text-sm font-semibold text-info-text">{view === "result" ? <Pencil className="size-4" aria-hidden /> : <ChevronLeft className="size-4" aria-hidden />}{view === "result" ? t("forgeEdit") : t("changeClass")}</button>
          </div>
        )}
      </div>

      <div className={cn("min-w-0 space-y-5", setup ? "lg:col-span-full" : "hidden lg:col-start-2 lg:row-start-1 lg:block xl:col-start-1")}>
        <section aria-label={t("forgeWho")} className={cn("space-y-2", view !== "who" && "hidden lg:block")}>
          <h2 className="text-xl font-bold lg:text-lg">{t("forgeWho")}</h2>
          <div className={cn("space-y-2", setup && "lg:grid lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start lg:gap-3 lg:space-y-0")}>
          <div data-motion="1" className="space-y-2">
          {cls && <div className="hidden lg:block"><ClassChip cls={{ slug: cls.s, name: classLabel(cls, lang), img: cls.img }} empty={t("pickClass")} action={t("changeClass")} expanded={classOpen} onClick={() => setClassOpen((v) => !v)} /></div>}
          <div className={cn(cls && !classOpen && "lg:hidden")}>
            <ClassPicker names label={t("class")} classes={cat.classes.map((c) => ({ slug: c.s, name: classLabel(c, lang), img: c.img }))} value={build.cls} onChange={pickClass} />
          </div>
          </div>
          <div data-motion="1" className="flex items-center gap-3 rounded-xl border border-border bg-card p-3">
            <ClassFigure cls={build.cls} sex={sex} icons={{}} label={t("sheetFigure")} className="h-28 w-24 shrink-0 lg:hidden" />
            <div className="min-w-0 flex-1 space-y-2">
              <div className="flex items-center justify-between gap-2 text-[15px] font-medium">{t("level")}<Stepper value={build.level} label={t("level")} min={1} max={200} onChange={(level) => patchBuild({ level })} /></div>
              <div className="flex items-center justify-between gap-2 text-[15px] font-medium">
                {t("sexLabel")}
                <div role="group" aria-label={t("sexLabel")} className="flex h-11 rounded-lg border border-border bg-background p-0.5">
                  {(["m", "f"] as const).map((v) => (
                    <button key={v} type="button" aria-pressed={sex === v} aria-label={t(v === "m" ? "sexM" : "sexF")} title={t(v === "m" ? "sexM" : "sexF")} onClick={() => patchBuild({ sex: v })} className={cn("grid w-11 place-items-center rounded-md", sex === v ? "bg-info-text text-background" : "text-muted-foreground hover:text-foreground")}>
                      {v === "m" ? <Mars className="size-4" aria-hidden /> : <Venus className="size-4" aria-hidden />}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
          </div>
          <div className={cn(bar, "lg:hidden")}>
            <button type="button" disabled={!cls} onClick={() => go("how")} className="btn-press h-13 w-full bg-brand text-base font-bold text-on-brand disabled:opacity-60">{t("forgeNext")}</button>
            {!cls && <p className="pt-1 text-center text-sm text-muted-foreground">{t("forgeNeedClass")}</p>}
          </div>
        </section>

        <div className={cn("space-y-3", view !== "how" && "hidden lg:block")}>
          <h2 className="text-xl font-bold lg:text-lg">{t("forgeHow")}</h2>
          <div className={cn("grid items-start gap-3", setup && "lg:grid-cols-2 xl:grid-cols-3")}>
            <div data-motion="1" className="min-w-0 space-y-3">
              <Block open={setup} title={`1. ${t("startTitle")}`} hint={start ? t(`preset.${start}`) : t("startOwn")} text={t("startHint")}><ForgeStart draft={draft} onChange={setDraft} /></Block>
              <Block open={setup} title={`2. ${t("forgeElements")}`} hint={elementsOf(draft).map((k) => t(EL_NAME[k])).join(", ")} text={t("elementsHint")}><ForgeElements draft={draft} onChange={setDraft} /></Block>
            </div>
            <div data-motion="1" className="min-w-0">
              <Block open title={`3. ${t("goalsTitle")}`} hint={goalsText || undefined}><ForgeGoals draft={draft} stats={result.stats} show={tried ? figure : undefined} unmet={tried ? unmet : []} onChange={patch} /></Block>
            </div>
            <div data-motion="1" className={cn("min-w-0 space-y-3", setup && "lg:max-xl:col-span-2 lg:max-xl:grid lg:max-xl:grid-cols-2 lg:max-xl:items-start lg:max-xl:gap-3 lg:max-xl:space-y-0")}>
              <Block open={setup} icon={<Lock className="size-5 shrink-0 text-info-text" aria-hidden />} title={`4. ${t("keepTitle")}`} hint={t("keepCount", { n: draft.kept.length })} text={t("keepHint")}>
                <KeepBox draft={draft} cat={cat} lang={lang} saved={saved} proposed={again} onChange={setDraft} onOpen={setPiece} onBrowse={() => openPicker("any")} />
                {(draft.kept.length > 0 || !setup) && <div className="mt-2">{keepLine}</div>}
              </Block>
              <Block open={setup} icon={<Ban className="size-5 shrink-0 text-danger" aria-hidden />} title={`5. ${t("avoidTitle")}`} hint={t("avoidCount", { n: draft.banned.length + draft.avoid.length + (draft.missing.length ? 1 : 0) })} text={t("avoidHint")}><AvoidBox draft={draft} cat={cat} lang={lang} onChange={setDraft} /></Block>
            </div>
          </div>
          <div className={cn("grid items-start gap-2.5", setup && "lg:grid-cols-2 lg:gap-3")}>
            <Fold title={t("characteristics")} hint={t(draft.plan ? "pointsAuto" : "pointsHand")}><ForgePoints draft={draft} cls={cls} points={build.points} capital={result.capital} onChange={patch} /></Fold>
            <Fold title={t("forgeAdvanced")} hint={t("forgeAdvancedHint")}>
              <ForgeOptions options={draft.options} cat={cat} onChange={(options) => patch({ options })} />
              <ForgeFine draft={draft} onChange={patch} />
            </Fold>
            <Fold title={t("importTitle")}>
              <p className="text-sm text-muted-foreground">{t("importHelp")}</p>
              <textarea value={listText} onChange={(e) => setListText(e.target.value)} rows={5} className="w-full rounded-lg border border-border bg-background p-3 text-base" placeholder={t("importPlaceholder")} aria-label={t("importTitle")} />
              <button type="button" onClick={importList} disabled={!listText.trim()} className={cn(second, "w-full")}>{t("importDo")}</button>
              {unknown.length > 0 && <p className="text-sm text-danger">{t("importUnknown")} {unknown.join(", ")}</p>}
            </Fold>
            <Fold title={t("historyTitle")} hint={past.length ? String(past.length) : undefined}>
              <ForgeHistory
                list={past} cat={cat} onRemove={(s) => keepPast(past.filter((x) => x !== s))} onClear={() => keepPast([])}
                onOpen={(s) => { const d = reopened(draft, s, newId(), (slug) => cat.classBySlug.get(slug)); if (!d) return; stop(); setResults([]); setExcluded([]); setPart("gear"); setDraft(d); go("result"); }}
              />
            </Fold>
          </div>
          <div className={cn(bar, "lg:bottom-0 lg:mx-0 lg:rounded-t-xl lg:bg-transparent lg:px-0")}>
            {issues.length > 0 && (
              <ul className="space-y-2 rounded-lg border border-danger/50 bg-[color-mix(in_oklab,var(--danger)_12%,var(--card))] p-3 text-sm" aria-live="polite">
                {issues.flatMap((x) =>
                  x.kind === "level" ? [
                    <li key="level" className="flex flex-wrap items-center gap-2">
                      {t("lockLevel", { items: x.items.map((i) => itemName(i, lang)).join(", "), level: x.level })}
                      <button type="button" onClick={() => patchBuild({ level: x.level })} className="h-9 rounded-lg border border-border bg-background px-3 font-semibold">{t("lockLevelFix", { level: x.level })}</button>
                    </li>,
                  ] : x.kind === "prysma" ? [<li key="prysma">{t("lockPrysma")}</li>]
                    : x.items.map((it) => <li key={`${x.kind}${it.i}`}>{t(x.kind === "points" ? "lockPoints" : "lockGoals", { item: itemName(it, lang), need: it.q ? conditionText(it.q, statName, lang) : "" })}</li>),
                )}
              </ul>
            )}
            {main}
            {why && <p className="pt-1 text-center text-sm text-muted-foreground">{why}</p>}
          </div>
          <button type="button" onClick={() => go("result")} className={cn(second, "w-full", !setup && "lg:hidden")}>{worn > 0 ? t("forgeSee") : t("forgeByHand")}</button>
        </div>
      </div>

      <div className={cn("min-w-0 space-y-3 lg:col-start-1 lg:row-span-2 lg:row-start-1 xl:col-start-2", part !== "gear" && "xl:col-span-2", setup && "hidden")}>
        <SegmentedButtons label={t("forgeParts")} value={part} onChange={setPart} items={[{ id: "gear", label: t("forgePart_gear"), icon: <Shirt className="size-4" aria-hidden /> }, { id: "stats", label: t("forgePart_stats"), icon: <SquareUser className="size-4" aria-hidden /> }, { id: "spells", label: t("forgePart_spells"), icon: <Sparkles className="size-4" aria-hidden /> }]} className="[--band-accent:var(--info)]" />
        {part === "gear" && (
          <>
        <div className="hidden lg:block">{adder}</div>
        <div ref={stage} className="scroll-mt-32 space-y-3">
          {at >= 0 && list.length > 1 && <Proposals list={list} at={at} asked={draft.objectives.map((o) => o.stat)} onShow={show} />}
          <CharacterStage build={build} cat={cat} open={piece} onOpen={onTile} sex={sex} symbol={cls?.img} kept={kept} runes={gems} />
        </div>
        {worn > 0 && <div className="xl:hidden"><SheetTotals stats={result.stats} gear={result.gear} /></div>}
        {worn > 0 && <div className="lg:hidden">{nameField}</div>}
        <div className={cn(bar, "lg:hidden")}>
          <div className="flex gap-2">
            {worn > 0 && <button type="button" onClick={save} className={mini}><Save className="size-4 shrink-0" aria-hidden />{t("save")}</button>}
            {worn > 0 && <button type="button" onClick={tryIt} aria-label={t("poutchTest")} className={mini}><Swords className="size-4 shrink-0" aria-hidden />{t("forgeTry")}</button>}
            <div className={cn("min-w-0 flex-1", worn > 0 && "[&_button]:text-sm [&_svg]:hidden")}>{main}</div>
          </div>
        </div>
        {why && <p className="text-center text-sm text-muted-foreground lg:hidden">{why}</p>}
        {worn > 0 && <div className="grid grid-cols-2 gap-2 lg:hidden">{more}</div>}
        {results.length > 0 && worn > 0 && draft.objectives.length > 0 && (
          <section data-motion="1" aria-label={t("solverGoals")} className="rounded-xl border border-border bg-card p-3 text-sm sm:px-4">
            <p className={cn("text-[15px] font-bold", met.of > 0 && (met.n < met.of ? "text-danger" : "text-teal-text"))} aria-live="polite">{met.of > 0 ? t("goalsMet", met) : t("solverGoals")}</p>
            <ul className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1">
              {draft.objectives.map((o) => {
                const no = o.mode === "atLeast" && unmet.includes(o.stat);
                return (
                  <li key={o.stat} className={cn("flex items-center gap-1.5", no && "text-danger")}>
                    <StatIcon k={o.stat} />{statName(o.stat)} <b className="tabular-nums">{figure(o.stat)}</b>
                    {o.mode === "atLeast" ? no && <span>/ {o.value}{unit(o.stat)}</span> : <span className="text-muted-foreground">{t("goalTop")}</span>}
                    {!no && o.mode === "atLeast" && <Check className="size-4 text-teal-text" aria-hidden />}
                  </li>
                );
              })}
            </ul>
            {unmet.length > 0 && draft.kept.length > 0 && <p className="mt-1.5">{t("unmetLocks")}</p>}
          </section>
        )}
        {issues.length === 0 && result.warnings.length > 0 && (
          <ul className="space-y-1 rounded-lg border border-danger/50 bg-danger/10 p-3 text-sm">
            {result.warnings.map((w) => <li key={w}>{t(`warn.${w}` as "warn.level")}</li>)}
          </ul>
        )}
        {worn > 0 ? <GearList build={build} cat={cat} kept={kept} crafted={crafted} excluded={excluded} onOpen={onTile} /> : <p className="rounded-xl border border-dashed border-border p-4 text-sm text-muted-foreground xl:hidden">{t("forgeEmpty")}</p>}
        {uses.some(([, n]) => n > 0) && <p className="text-sm text-muted-foreground">{t("usesTitle")} {uses.filter(([, n]) => n > 0).map(([k, n]) => t(k, { n })).join(", ")}.</p>}
        {keepLine}
          </>
        )}
        {part === "stats" && <div className="space-y-3">{sheet}</div>}
        {part === "spells" && (cls ? (
          <>
            <SpellPicker build={build} name={build.name.trim() || autoName} cat={cat} onChange={patchBuild} />
            <div className={cn(bar, "lg:bottom-0 lg:mx-0 lg:px-0")}>
              <div className="grid grid-cols-2 gap-2">
                <button type="button" onClick={save} disabled={!worn} className={second}><Save className="size-4 shrink-0" aria-hidden />{t("save")}</button>
                <button type="button" onClick={tryIt} disabled={!worn} className={second}><Swords className="size-4 shrink-0" aria-hidden /><span className="truncate">{t("poutchTest")}</span></button>
              </div>
              {!worn && <p className="pt-1 text-center text-sm text-muted-foreground">{t("spellsNoGear")}</p>}
            </div>
          </>
        ) : <p className="rounded-xl border border-dashed border-border p-4 text-sm text-muted-foreground">{t("forgeNeedClass")}</p>)}
      </div>

      {part === "gear" && !setup && <div className="hidden min-w-0 space-y-3 lg:col-start-2 lg:row-start-2 lg:block xl:col-start-3 xl:row-start-1">{sheet}</div>}

      {picking && createPortal(
        <div className="lg:fixed lg:inset-0 lg:z-[100] lg:grid lg:place-items-center lg:bg-black/60 lg:p-6" onClick={(e) => e.target === e.currentTarget && closePicker()}>
          <div className="lg:w-full lg:max-w-3xl">
            <ItemPicker cat={cat} slot={picking === "any" ? null : picking} title={picking === "any" ? t("lockAny") : slotName(picking)} level={build.level} maxLevel={picking === "any" ? 200 : build.level} lang={lang} filters={filters} onFilters={setFilters} onClose={closePicker} onPick={pick}>
              {(picking === "pet" || picking === "mount") && <SegmentedButtons label={t("petOrMount")} value={picking} onChange={(v) => setPicking(v)} items={[{ id: "pet" as const, label: t("slotPet") }, { id: "mount" as const, label: t("slotMount") }]} />}
            </ItemPicker>
          </div>
        </div>,
        document.body,
      )}
      {piece && open && (
        <PieceSheet
          item={open} slot={piece} build={build} kept={kept.has(piece)} cat={cat} onClose={closePiece}
          onKeep={() => setDraft((d) => toggleKeep(d, piece))} onExo={(e) => craft(piece, (b) => ({ exo: withExo(b.exo, piece, e) }))} onRune={(r) => craft(piece, (b) => ({ rune: put(b.rune, piece, r), hand: put(b.hand, piece, null) }))} onDraco={(v) => craft(piece, (b) => ({ draco: put(b.draco, piece, v), hand: put(b.hand, piece, null) }))}
          onHand={(id, n) => craft(piece, (b) => ({ hand: id === null ? put(b.hand, piece, null) : typed(b.hand, piece, id, n) }))}
          onForged={(x) => craft(piece, () => ({ forged: x ?? undefined }))}
          onSwap={() => openPicker(piece)} onRemove={() => { setDraft((d) => remove(d, piece)); setExcluded((x) => x.filter((s) => s !== piece)); closePiece(); }}
          onBan={() => { setDraft((d) => ban(d, open.i)); setExcluded((x) => [...x.filter((s) => s !== piece), piece]); closePiece(); toast(t("banToast")); }}
        />
      )}
    </div>
    </ItemTips>
  );
}
