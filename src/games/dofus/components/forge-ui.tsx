"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useLocale, useTranslations } from "next-intl";
import { ArrowLeftRight, ChevronDown, ChevronLeft, ChevronRight, Hammer, Mars, RefreshCw, Save, Search, Swords, Venus } from "lucide-react";
import { cn } from "@/lib/utils";
import { CopyButton } from "@/components/common/copy-button";
import { toast } from "@/components/common/toaster";
import { Link, useRouter } from "@/i18n/navigation";
import { className as classLabel, itemName } from "../catalog-lite";
import { browse, EFFORT, freshDraft, place, planOf, pointsOf, readDraft, remove, toggleKeep, wear, weighed, type Draft } from "../forge";
import { noFilters, type ItemFilters } from "../item-search";
import { conditionText, lockIssues } from "../locks";
import { dracoKind, dracosFor, applyRune, canRune } from "../mage";
import { canExo, computeBuild, decodeBuild, encodeBuild, parseItemList, SLOT_IDS, withExo, type Build, type Item, type SlotId } from "../model";
import { PASSIVE_RULES, passiveKind, passivesFor, stacksOf } from "../passives";
import { scoreStats, solve, type SolvedBuild } from "../solver";
import { CharacterStage, SheetPassives, SheetStats, SheetTotals } from "./character-sheet";
import { ForgeGoals } from "./forge-goals";
import { DRACO_COLOR, ForgeOptions, optionsOn } from "./forge-options";
import { ItemPicker } from "./item-picker";
import { ModePicker } from "./mode-ui";
import { newId, useBuilds } from "./my-data";
import { PieceSheet } from "./piece-sheet";
import { StatText } from "./stat-icon";
import { ClassPicker, SegmentedButtons } from "./ui";
import { useCatalog } from "./use-catalog";

type Lang = "fr" | "en";
type Tab = "goals" | "options" | "sheet";
const KEY = "1diff:dofus:forge";
const PLACES = 16;

/** La Forge: one screen to make a build. The player places what they want, says what the build must reach, and the search fills the rest. */
export function ForgeUi() {
  const t = useTranslations("Dofus");
  const lang = useLocale() as Lang;
  const cat = useCatalog();
  const router = useRouter();
  const [saved, updateSaved, savedReady] = useBuilds();
  const [draft, setDraft] = useState<Draft>(() => freshDraft("pending"));
  const [ready, setReady] = useState(false);
  const [tab, setTab] = useState<Tab>("goals");
  /** The place whose items are being searched ("any": every place), or whose piece is open. */
  const [picking, setPicking] = useState<SlotId | "any" | null>(null);
  const [piece, setPiece] = useState<SlotId | null>(null);
  const [classOpen, setClassOpen] = useState(false);
  const [filters, setFilters] = useState<ItemFilters>(() => noFilters());
  const [results, setResults] = useState<SolvedBuild[]>([]);
  const [progress, setProgress] = useState<number | null>(null);
  const [listText, setListText] = useState("");
  const [unknown, setUnknown] = useState<string[]>([]);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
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
    if (loaded.current && !opened && !item && !known) return;
    setDraft((cur) => {
      let d = start ?? cur;
      if (opened) d = { ...d, build: opened, kept: SLOT_IDS.filter((s) => opened.slots[s] != null), plan: planOf(opened, cat.classBySlug.get(opened.cls)) };
      if (item) d = place(d, item) ?? d;
      if (known) d = Object.keys(d.build.slots).length && d.build.cls !== cls ? { ...freshDraft(newId()), options: d.options, build: { ...freshDraft(newId()).build, cls } } : { ...d, build: { ...d.build, cls } };
      return d;
    });
    loaded.current = true;
    setReady(true);
    if (opened) setResults([]);
    if (!waiting && p.size) window.history.replaceState(null, "", window.location.pathname);
  }, [cat, savedReady, saved]);
  useEffect(() => {
    if (ready) localStorage.setItem(KEY, JSON.stringify(draft));
  }, [draft, ready]);

  const cls = cat?.classBySlug.get(draft.build.cls);
  const build = useMemo((): Build => {
    const items = cat ? Object.values(draft.build.slots).flatMap((id) => cat.itemById.get(id as number) ?? []) : [];
    return { ...draft.build, points: pointsOf(draft, cls), passives: passivesFor(items, draft.options.passives) };
  }, [cat, cls, draft]);
  const result = useMemo(() => (cat ? computeBuild(build, cat.itemById, cat.setById, cls) : null), [cat, build, cls]);
  const kept = useMemo(() => new Set(draft.kept), [draft.kept]);
  const locked = useMemo(() => Object.fromEntries(draft.kept.map((s) => [s, draft.build.slots[s]])) as Build["slots"], [draft.kept, draft.build.slots]);
  const issues = useMemo(() => (cat ? lockIssues({ level: build.level, cls, points: build.points, scrolls: build.scrolls, locked, objectives: draft.objectives }, cat.itemById) : []), [cat, build, cls, locked, draft.objectives]);
  const closePiece = useCallback(() => setPiece(null), []);
  const closePicker = useCallback(() => setPicking(null), []);

  if (!cat || !result || !ready) return <p className="animate-pulse text-muted-foreground">{t("loading")}</p>;

  const patch = (p: Partial<Draft>) => setDraft((d) => ({ ...d, ...p }));
  const patchBuild = (p: Partial<Build>) => setDraft((d) => ({ ...d, build: { ...d.build, ...p } }));
  const statName = (k: string) => t(`stat.${k}` as "stat.ap");
  const worn = Object.keys(build.slots).length;
  const full = draft.kept.length >= PLACES;
  const running = progress !== null;
  const { list, at } = browse(results, draft);
  const goals = draft.objectives.filter((o) => o.mode === "atLeast");
  const unmet = scoreStats(result.stats, draft.objectives).unmet;
  const slotName = (s: SlotId) => (s === "pet" || s === "mount" ? t("petOrMount") : t(`slots.${s}` as "slots.amulet"));

  const run = () => {
    if (running || full || draft.objectives.length === 0 || issues.length > 0) return;
    const [gens, pop] = EFFORT[draft.effort];
    const { passives } = draft.options;
    const stacks = Object.fromEntries(Object.keys(PASSIVE_RULES).flatMap((id) => { const it = cat.itemById.get(Number(id)); const n = it && passives[passiveKind(it)] ? stacksOf(it.i, passives.stacks) : 0; return n ? [[id, n]] : []; }));
    const it = solve({
      level: build.level, roll: build.roll, scrolls: build.scrolls, cls, points: build.points, locked, exo: build.exo, rune: build.rune, draco: build.draco, mage: draft.options.mage, passives: stacks,
      banned: new Set(draft.banned), objectives: weighed(draft.objectives), items: cat.items, byId: cat.itemById, setsById: cat.setById, generations: gens, population: pop, seed: Date.now() % 100000,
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
          if (r.value[0]) setDraft((d) => ({ ...d, build: wear(d.build, r.value[0]) }));
          stage.current?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "nearest" });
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

  const save = () => {
    const id = build.id === "pending" ? newId() : build.id;
    const next: Build = { ...build, id, name: build.name.trim() || t("untitled"), at: new Date().toISOString() };
    delete next.craft;
    patchBuild({ id, name: next.name });
    // The workshop may have moved on since this screen opened the build: its latest counts are the ones to keep.
    updateSaved((cur) => {
      const craft = cur.find((x) => x.id === id)?.craft;
      return [craft ? { ...next, craft } : next, ...cur.filter((x) => x.id !== id)].slice(0, 60);
    });
    toast(t("savedInBuildsToast"));
    return next;
  };
  const fresh = () => {
    setDraft((d) => { const n = freshDraft(newId()); return { ...n, options: d.options, effort: d.effort, plan: d.plan ?? n.plan, objectives: d.objectives, build: { ...n.build, cls: d.build.cls, level: d.build.level, sex: d.build.sex } }; });
    setResults([]);
  };
  const importList = () => {
    const r = parseItemList(listText, cat.items);
    setDraft((d) => (Object.entries(r.slots) as [SlotId, number][]).reduce((a, [s, id]) => place(a, cat.itemById.get(id)!, s) ?? a, d));
    setUnknown(r.unknown);
    toast(t("listDone", { n: Object.keys(r.slots).length }));
  };
  const shareUrl = () => `${window.location.origin}${lang === "en" ? "/en" : ""}/dofus/la-forge?partage=${encodeBuild(build)}`;

  const open = piece && build.slots[piece] != null ? cat.itemById.get(build.slots[piece] as number) : undefined;
  // Only the choices the item can really take: the sheet and the totals ignore the others.
  const crafted = SLOT_IDS.flatMap((s) => {
    const it: Item | undefined = build.slots[s] == null ? undefined : cat.itemById.get(build.slots[s] as number);
    if (!it) return [];
    const exo = build.exo?.[s] && canExo(it, build.exo[s]!) ? build.exo[s] : undefined;
    const rune = !exo && build.rune?.[s] && canRune(it, it.f, build.rune[s]!) ? build.rune[s] : undefined;
    const draco = build.draco?.[s] && dracosFor(it, rune ? applyRune(it.f, rune) : it.f).includes(build.draco[s]!) ? build.draco[s] : undefined;
    return [{ s, exo, rune, draco }];
  });
  const gems = Object.fromEntries(crafted.flatMap(({ s, draco }) => (draco ? [[s, DRACO_COLOR[dracoKind(draco)]]] : []))) as Partial<Record<SlotId, string>>;
  const uses = [["usesExo", crafted.filter((c) => c.exo).length], ["usesDraco", crafted.filter((c) => c.draco).length], ["usesTranscend", crafted.filter((c) => c.rune?.[0] === "t").length], ["usesOver", crafted.filter((c) => c.rune?.[0] === "o").length]] as const;
  const missed = (k: string) => { const o = goals.find((x) => x.stat === k); return t("unmetBy", { stat: statName(k), have: result.stats[k] ?? 0, want: o?.value ?? 0 }); };
  const sex = build.sex ?? "m";

  const main = (
    <button type="button" onClick={run} disabled={running || full || draft.objectives.length === 0 || issues.length > 0} className="btn-press relative flex h-12 min-w-0 flex-[1.4] items-center justify-center gap-2 overflow-hidden bg-brand px-3 font-bold text-on-brand disabled:opacity-60">
      {running ? (
        <>
          <span aria-hidden className="absolute inset-y-0 left-0 bg-white/25 transition-[width] duration-150" style={{ width: `${Math.round(progress * 100)}%` }} />
          <span className="relative text-sm whitespace-nowrap" aria-live="polite">{progress >= 1 ? t("finishing") : `${t("running")} ${Math.round(progress * 100)} %`}</span>
        </>
      ) : at >= 0 ? <><RefreshCw className="size-5 shrink-0" aria-hidden />{t("rerun")}</> : <><Hammer className="size-5 shrink-0" aria-hidden />{t("forgeFill")}</>}
    </button>
  );
  const second = "flex h-12 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-lg border border-border bg-card px-2 text-sm font-semibold hover:border-brand/60";

  return (
    <div className="grid items-start gap-3 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-5 xl:grid-cols-[340px_minmax(0,1fr)_330px] min-[1400px]:-mx-10 min-[1400px]:grid-cols-[370px_minmax(0,1fr)_370px]">
      <div className="min-w-0 space-y-3 lg:col-start-1 lg:row-span-2 lg:row-start-1 xl:col-start-2">
        <button type="button" onClick={() => openPicker("any")} className="flex h-12 w-full items-center gap-2.5 rounded-lg border border-border bg-background px-3 text-left text-muted-foreground hover:border-brand/60">
          <Search className="size-4 shrink-0" aria-hidden /><span className="truncate">{t("forgeAdd")}</span>
        </button>
        <div ref={stage} className="scroll-mt-32 space-y-3">
          {at >= 0 && (
            <div className="flex h-13 items-center rounded-xl border border-brand/60 bg-card">
              <button type="button" aria-label={t("propPrev")} disabled={list.length < 2} onClick={() => show(at - 1)} className="grid h-full w-12 place-items-center rounded-lg hover:bg-muted disabled:opacity-40"><ChevronLeft className="size-5" aria-hidden /></button>
              <p className="flex-1 py-1.5 text-center leading-tight" aria-live="polite"><b>{t("propAt", { n: at + 1, of: list.length })}</b>{goals.length > 0 && <span className={cn("block text-xs", unmet.length ? "text-danger" : "text-muted-foreground")}>{t("goalsMet", { n: goals.length - unmet.length, of: goals.length })}</span>}</p>
              <button type="button" aria-label={t("propNext")} disabled={list.length < 2} onClick={() => show(at + 1)} className="grid h-full w-12 place-items-center rounded-lg hover:bg-muted disabled:opacity-40"><ChevronRight className="size-5" aria-hidden /></button>
            </div>
          )}
          <CharacterStage build={build} cat={cat} open={piece} onOpen={onTile} sex={sex} symbol={cls?.img} kept={kept} runes={gems}>
            <div className="grid grid-cols-[minmax(0,1fr)_64px_auto] gap-2">
              <button type="button" onClick={() => setClassOpen((v) => !v)} aria-expanded={classOpen} className="flex h-11 min-w-0 items-center gap-2 rounded-lg border border-border bg-background/75 px-2 text-left hover:border-brand/60">
                {cls && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={cls.img} alt="" width={28} height={28} className="size-7 shrink-0 object-contain" />
                )}
                <span className="min-w-0 flex-1 truncate font-semibold">{cls ? classLabel(cls, lang) : t("pickClass")}</span>
                <ChevronDown className={cn("size-4 shrink-0 text-muted-foreground transition-transform", classOpen && "rotate-180")} aria-hidden />
              </button>
              <label className="relative">
                <span className="absolute top-0.5 left-0 w-full text-center text-[10px] text-muted-foreground">{t("level")}</span>
                <input type="number" inputMode="numeric" min={1} max={200} value={build.level} onChange={(e) => patchBuild({ level: Math.min(200, Math.max(1, Number(e.target.value) || 1)) })} className="h-11 w-full rounded-lg border border-border bg-background/75 px-1 pt-3 text-center font-semibold tabular-nums [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none" />
              </label>
              <div role="group" aria-label={t("sexLabel")} className="flex h-11 rounded-lg border border-border bg-background/75 p-0.5">
                {(["m", "f"] as const).map((v) => (
                  <button key={v} type="button" aria-pressed={sex === v} aria-label={t(v === "m" ? "sexM" : "sexF")} title={t(v === "m" ? "sexM" : "sexF")} onClick={() => patchBuild({ sex: v })} className={cn("grid w-9 place-items-center rounded-md", sex === v ? "bg-brand text-on-brand" : "text-muted-foreground hover:text-foreground")}>
                    {v === "m" ? <Mars className="size-4" aria-hidden /> : <Venus className="size-4" aria-hidden />}
                  </button>
                ))}
              </div>
            </div>
            {classOpen && (
              <div className="mt-2 rounded-xl border border-border bg-background p-2">
                <ClassPicker label={t("class")} classes={cat.classes.map((c) => ({ slug: c.s, name: classLabel(c, lang), img: c.img }))} value={build.cls} allowNone noneLabel={t("anyClass")} onChange={(v) => { patchBuild({ cls: v }); setClassOpen(false); }} />
              </div>
            )}
          </CharacterStage>
        </div>
        <div className="flex flex-wrap items-center gap-x-3 text-sm text-muted-foreground">
          <p className="mr-auto">{full ? t("lockAll") : t("forgeState", { kept: draft.kept.length, left: PLACES - draft.kept.length })}</p>
          {draft.kept.length > 0 && <button type="button" onClick={() => patch({ kept: [] })} className="min-h-9 underline underline-offset-2">{t("keepNone")}</button>}
          {worn > draft.kept.length && <button type="button" onClick={() => patch({ kept: SLOT_IDS.filter((s) => build.slots[s] != null) })} className="min-h-9 underline underline-offset-2">{t("keepAll")}</button>}
        </div>
        {worn > 0 && (
          <div className="space-y-2 xl:hidden">
            <SheetTotals stats={result.stats} />
          </div>
        )}
        {uses.some(([, n]) => n > 0) && <p className="text-sm text-muted-foreground">{t("usesTitle")} {uses.filter(([, n]) => n > 0).map(([k, n]) => t(k, { n })).join(", ")}.</p>}
        {at >= 0 && unmet.length > 0 && (
          <div className="space-y-1 rounded-lg border border-danger/50 bg-danger/10 p-3 text-sm">
            <p className="flex flex-wrap gap-x-3 gap-y-1">{unmet.map((k) => <StatText key={k} k={k}>{missed(k)}</StatText>)}</p>
            {draft.kept.length > 0 && <p>{t("unmetLocks")}</p>}
          </div>
        )}
        {issues.length > 0 && (
          <ul className="space-y-2 rounded-lg border border-danger/50 bg-danger/10 p-3 text-sm" aria-live="polite">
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
        {issues.length === 0 && result.warnings.length > 0 && (
          <ul className="space-y-1 rounded-lg border border-danger/50 bg-danger/10 p-3 text-sm">
            {result.warnings.map((w) => <li key={w}>{t(`warn.${w}` as "warn.level")}</li>)}
          </ul>
        )}
      </div>

      <div className="min-w-0 space-y-3 lg:col-start-2 lg:row-start-1 xl:col-start-1">
        <div role="tablist" aria-label={t("solverTitle")} className="flex rounded-xl border border-border bg-card/60 p-1 text-sm">
          {([["goals", t("solverGoals"), draft.objectives.length], ["options", t("tabOptions"), optionsOn(draft.options)], ["sheet", t("tabSheet"), 0]] as const).map(([id, label, n]) => {
            const on = tab === id;
            return (
              <button key={id} type="button" role="tab" aria-selected={on} onClick={() => setTab(id)} className={cn("flex h-10 flex-1 items-center justify-center gap-1.5 rounded-lg", on ? "bg-background font-semibold shadow-[inset_0_-2px_0_var(--brand)]" : "text-muted-foreground hover:text-foreground", id === "sheet" && "xl:hidden", id === "goals" && tab === "sheet" && "xl:bg-background xl:font-semibold xl:text-foreground xl:shadow-[inset_0_-2px_0_var(--brand)]")}>
                {label}{n > 0 && <span className="rounded-full bg-muted px-1.5 text-xs tabular-nums">{n}</span>}
              </button>
            );
          })}
        </div>
        <div className={cn(tab === "options" && "hidden", tab === "sheet" && "hidden xl:block")}>
          <ForgeGoals draft={draft} cls={cls} stats={result.stats} points={build.points} capital={result.capital} onChange={patch} />
        </div>
        <div className={cn(tab !== "options" && "hidden")}><ForgeOptions options={draft.options} cat={cat} onChange={(options) => patch({ options })} /></div>
        {draft.banned.length > 0 && tab !== "sheet" && (
          <section aria-label={t("banned")} className="space-y-2">
            <p className="text-sm text-muted-foreground">{t("banned")}</p>
            <ul className="flex flex-wrap gap-1.5">
              {draft.banned.flatMap((id) => cat.itemById.get(id) ?? []).map((it) => <li key={it.i}><button type="button" aria-label={t("unban", { item: itemName(it, lang) })} onClick={() => patch({ banned: draft.banned.filter((x) => x !== it.i) })} className="min-h-9 rounded-full border border-danger/50 px-3 text-sm text-muted-foreground line-through">{itemName(it, lang)}</button></li>)}
            </ul>
          </section>
        )}
        <div className="hidden lg:flex">{main}</div>
      </div>

      <div className={cn("min-w-0 space-y-3 lg:col-start-2 lg:row-start-2 xl:col-start-3 xl:row-start-1", tab !== "sheet" && "hidden xl:block")}>
        <div className="grid grid-cols-2 gap-2">
          <button type="button" onClick={save} className="btn-press hidden h-11 items-center justify-center bg-brand font-bold text-on-brand lg:flex">{t("save")}</button>
          <button type="button" onClick={() => router.push(`/dofus/poutch?b=${save().id}`)} className="hidden h-11 items-center justify-center gap-1.5 rounded-lg border border-border text-sm font-semibold hover:border-brand/60 lg:flex"><Swords className="size-4" aria-hidden />{t("poutchTest")}</button>
          <button type="button" onClick={() => router.push(`/dofus/comparer?a=${save().id}`)} className="flex h-11 items-center justify-center gap-1.5 rounded-lg border border-border text-sm font-semibold hover:border-brand/60"><ArrowLeftRight className="size-4" aria-hidden />{t("cmpDo")}</button>
          <button type="button" onClick={() => router.push(`/dofus/atelier?b=${save().id}`)} className="flex h-11 items-center justify-center gap-1.5 rounded-lg border border-border text-sm font-semibold hover:border-brand/60"><Hammer className="size-4" aria-hidden />{t("craftDo")}</button>
          <CopyButton text={shareUrl()} label={t("share")} done={t("shareDone")} className="h-11 justify-center px-3 text-sm" />
        </div>
        <input value={build.name} onChange={(e) => patchBuild({ name: e.target.value.slice(0, 60) })} placeholder={t("buildNamePlaceholder")} aria-label={t("buildName")} className="h-11 w-full rounded-lg border border-border bg-background px-3 text-base" />
        <div className="space-y-4 rounded-xl border border-border bg-card p-3 sm:p-4">
          <div className="hidden xl:block"><SheetTotals stats={result.stats} /></div>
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
          ["importTitle", (
            <div key="i" className="space-y-3">
              <p className="text-sm text-muted-foreground">{t("importHelp")}</p>
              <textarea value={listText} onChange={(e) => setListText(e.target.value)} rows={5} className="w-full rounded-lg border border-border bg-background p-3 text-sm" placeholder={t("importPlaceholder")} aria-label={t("importTitle")} />
              <button type="button" onClick={importList} disabled={!listText.trim()} className="btn-press h-11 bg-brand px-4 font-bold text-on-brand disabled:opacity-50">{t("importDo")}</button>
              {unknown.length > 0 && <p className="text-sm text-danger">{t("importUnknown")} {unknown.join(", ")}</p>}
            </div>
          )],
        ] as const).map(([title, body]) => (
          <details key={title} className="group rounded-xl border border-border bg-card px-4">
            <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between font-semibold">{t(title)}<ChevronDown className="size-4 text-muted-foreground transition-transform group-open:rotate-180" aria-hidden /></summary>
            <div className="pb-4">{body}</div>
          </details>
        ))}
        <div className="flex items-center justify-between gap-3 text-sm text-muted-foreground">
          <Link href="/dofus/builds" className="underline underline-offset-2">{t("myBuilds")}</Link>
          <button type="button" onClick={fresh} className="min-h-10 underline underline-offset-2">{t("newBuild")}</button>
        </div>
      </div>

      <div className="sticky bottom-[4.75rem] z-20 -mx-4 flex gap-2 border-t border-border bg-background/95 px-4 py-3 backdrop-blur-md lg:hidden">
        {worn > 0 && (
          <>
            <button type="button" onClick={save} className={second}><Save className="size-4 shrink-0 max-sm:hidden" aria-hidden /><span className="truncate">{t("save")}</span></button>
            <button type="button" onClick={() => router.push(`/dofus/poutch?b=${save().id}`)} className={second}><Swords className="size-4 shrink-0" aria-hidden /><span className="truncate">{t("forgePoutch")}</span></button>
          </>
        )}
        {main}
      </div>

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
          onKeep={() => setDraft((d) => toggleKeep(d, piece))} onExo={(e) => craft(piece, (b) => ({ exo: withExo(b.exo, piece, e) }))} onRune={(r) => craft(piece, (b) => ({ rune: put(b.rune, piece, r) }))} onDraco={(v) => craft(piece, (b) => ({ draco: put(b.draco, piece, v) }))}
          onSwap={() => openPicker(piece)} onRemove={() => { setDraft((d) => remove(d, piece)); closePiece(); }}
          onBan={() => { setDraft((d) => ({ ...remove(d, piece), banned: [...new Set([...d.banned, open.i])] })); closePiece(); toast(t("banToast")); }}
        />
      )}
    </div>
  );
}
