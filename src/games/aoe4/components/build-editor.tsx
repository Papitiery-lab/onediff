"use client";

import { useEffect, useRef, useState, useTransition, type KeyboardEvent } from "react";
import { Check, Download, ImagePlus, MoreHorizontal, Plus, Trash2, Upload } from "lucide-react";
import { deleteBuild, saveBuild } from "@/app/[locale]/aoe4/builds/editeur/actions";
import { Link, useRouter } from "@/i18n/navigation";
import { iconUrl } from "@/games/aoe4/aoe4guides/hosts";
import { StepText, type StepTextHandle } from "./step-text";
import { parseImport, toOverlayFile } from "@/games/aoe4/builds/import";
import { MAX_STEPS, STRATEGIES, type BuildDraft, type DraftStep } from "@/games/aoe4/builds/user-builds";
import { cn } from "@/lib/utils";

export type BuildEditorLabels = Record<
  | "name" | "civ" | "pickCiv" | "style" | "noStyle" | "description" | "video" | "videoHint" | "steps" | "time" | "villagers" | "food" | "wood" | "gold"
  | "stone" | "what" | "whatPlaceholder" | "addStep" | "addBelow" | "duplicate" | "remove" | "up" | "down" | "more" | "nextAge" | "prevAge" | "save" | "saved"
  | "view" | "delete" | "confirmDelete" | "errorInvalid" | "errorLimit" | "errorSignin" | "errorBusy" | "errorNotFound" | "stepN" | "localDraft" | "icons"
  | "iconsSearch" | "iconsPickCiv" | "iconsNone" | "iconsResources" | "iconsLandmarks" | "iconsUnits" | "iconsBuildings" | "iconsTechnologies" | "iconsLoading" | "import" | "importFile"
  | "importPaste" | "importPasteGo" | "importBad" | "importReplace" | "export" | "keys" | "copyOf" | "needs" | "needName" | "needCiv" | "needStep",
  string
>;

const GROUPS = ["resources", "units", "buildings", "landmarks", "technologies"] as const;
type Icon = { name: string; path: string; group: (typeof GROUPS)[number] };

const KEY = "1diff.aoe4.editeur";
const NO_ICONS: Record<string, string> = {};
const EMPTY_STEP: DraftStep = { age: 1, time: "", villagers: "", food: "", wood: "", gold: "", stone: "", text: "" };
const EMPTY: BuildDraft = { title: "", civ: "", strategy: "", description: "", video: "", steps: [{ ...EMPTY_STEP, time: "0:00", villagers: "6", food: "6" }] };
const input = "w-full rounded-lg border border-border bg-background px-3 py-2 text-base focus-visible:border-info focus-visible:outline-none sm:text-sm";
const small = "w-full min-w-0 rounded-md border border-border bg-background px-1 py-1.5 text-center text-base tabular-nums placeholder:text-xs placeholder:text-muted-foreground/70 focus-visible:border-info focus-visible:outline-none sm:text-sm";
const iconBtn = "grid size-9 shrink-0 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-30";
const RES = [["food", "text-danger"], ["wood", "text-teal-text"], ["gold", "text-mustard-text"], ["stone", "text-muted-foreground"]] as const;
const FIELDS = ["time", "villagers", "food", "wood", "gold", "stone", "text"] as const;
// One line per step from tablets up: six small numbers, the text, the buttons. On a phone the text and the buttons wrap under the numbers.
const ROW = "grid grid-cols-6 items-start gap-1.5 sm:grid-cols-[3.5rem_repeat(5,2.75rem)_minmax(0,1fr)_auto]";

/**
 * The build editor (Martin, 23/12): the build's card, then one line per step. Adding a step is one visible button under
 * every line or Alt+Enter; the rarer actions (age change, duplicate, move) sit in the line's menu. Pictures are picked in
 * a panel and written `{Name}` in the text. Saved on the player's account; the page, the timer and the overlay read it like any build.
 */
export function BuildEditor({ id, initial, civs, ages, strategies, labels: L, signedIn, lang }: {
  id: string | null; initial: BuildDraft | null; civs: { code: string; label: string }[]; ages: string[]; strategies: Record<string, string>; labels: BuildEditorLabels; signedIn: boolean; lang: "fr" | "en";
}) {
  // A new build keeps its lines on this device until it is saved (a reload or a sign-in in between loses nothing).
  const [d, setD] = useState<BuildDraft>(initial ?? EMPTY);
  useEffect(() => {
    if (initial) return;
    try {
      const saved = JSON.parse(window.localStorage.getItem(KEY) ?? "null") as BuildDraft | null;
      // eslint-disable-next-line react-hooks/set-state-in-effect -- one read of localStorage after hydration
      if (saved?.steps?.length) setD(saved);
    } catch {
      /* nothing saved */
    }
  }, [initial]);
  const [needsOpen, setNeedsOpen] = useState(false);
  const [state, setState] = useState<{ kind: "idle" } | { kind: "saved"; id: string } | { kind: "error"; error: string }>({ kind: "idle" });
  const [pending, start] = useTransition();
  const router = useRouter();
  const list = useRef<HTMLOListElement>(null);
  const fields = useRef<(StepTextHandle | null)[]>([]);
  const [focus, setFocus] = useState<{ step: number; field: (typeof FIELDS)[number] } | null>(null);
  useEffect(() => {
    if (!focus) return;
    list.current?.querySelector<HTMLElement>(`[data-step="${focus.step}"] [data-field="${focus.field}"]`)?.focus();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the focus request is consumed once the line exists
    setFocus(null);
  }, [focus]);

  const update = (next: BuildDraft) => {
    setD(next);
    setState({ kind: "idle" });
    if (!id) {
      try {
        window.localStorage.setItem(KEY, JSON.stringify(next));
      } catch {
        /* private mode */
      }
    }
  };
  const setStep = (i: number, patch: Partial<DraftStep>) => update({ ...d, steps: d.steps.map((s, j) => (j === i ? { ...s, ...patch } : s)) });
  const move = (i: number, by: number) => {
    const steps = [...d.steps];
    const j = i + by;
    if (j < 0 || j >= steps.length) return;
    [steps[i], steps[j]] = [steps[j], steps[i]];
    update({ ...d, steps });
    setFocus({ step: j, field: "text" });
  };
  const add = (after: number, copy = false) => {
    if (d.steps.length >= MAX_STEPS) return;
    const base = d.steps[after];
    // A new line starts from the one above: same age, same villagers at work, a time and a text to write.
    const fresh: DraftStep = copy ? { ...base } : { ...EMPTY_STEP, age: base?.age ?? 1, food: base?.food ?? "", wood: base?.wood ?? "", gold: base?.gold ?? "", stone: base?.stone ?? "" };
    update({ ...d, steps: [...d.steps.slice(0, after + 1), fresh, ...d.steps.slice(after + 1)] });
    setFocus({ step: after + 1, field: "time" });
  };
  // An age change applies from a line to the end: the lines that follow are played in that age too.
  const shiftAge = (from: number, by: number) => {
    const target = Math.min(4, Math.max(1, d.steps[from].age + by));
    update({ ...d, steps: d.steps.map((s, j) => (j >= from ? { ...s, age: by > 0 ? Math.max(s.age, target) : Math.min(s.age, target) } : s)) });
  };
  const onKey = (i: number, field: (typeof FIELDS)[number]) => (e: KeyboardEvent<HTMLElement>) => {
    if (e.altKey && e.key === "Enter") {
      e.preventDefault();
      add(i, e.shiftKey);
    } else if (e.altKey && (e.key === "ArrowUp" || e.key === "ArrowDown")) {
      e.preventDefault();
      move(i, e.key === "ArrowUp" ? -1 : 1);
    } else if (e.key === "Enter" && field !== "text") {
      e.preventDefault();
      setFocus({ step: i, field: FIELDS[FIELDS.indexOf(field) + 1] });
    }
  };

  // Pictures: the list of the chosen civilization, fetched the first time the panel opens.
  const [picker, setPicker] = useState<number | null>(null);
  const [icons, setIcons] = useState<{ civ: string; list: Icon[] } | null>(null);
  const [group, setGroup] = useState<(typeof GROUPS)[number]>("resources");
  const [query, setQuery] = useState("");
  useEffect(() => {
    if (picker === null || !d.civ || icons?.civ === d.civ) return;
    let live = true;
    fetch(`/api/aoe4/builds/icones?civ=${d.civ}&lang=${lang}`)
      .then((r) => (r.ok ? r.json() : { icons: [] }))
      .then((j: { icons?: Icon[] }) => live && setIcons({ civ: d.civ, list: j.icons ?? [] }))
      .catch(() => live && setIcons({ civ: d.civ, list: [] }));
    return () => {
      live = false;
    };
  }, [picker, d.civ, icons?.civ, lang]);
  const insert = (i: number, icon: Icon) => {
    const field = fields.current[i];
    const at = field?.caret() ?? { start: d.steps[i].text.length, end: d.steps[i].text.length };
    const before = d.steps[i].text.slice(0, at.start);
    const token = `${before && !/\s$/.test(before) ? " " : ""}{${icon.name}} `;
    const text = (before + token + d.steps[i].text.slice(at.end)).slice(0, 500);
    update({ ...d, icons: { ...d.icons, [icon.name]: icon.path }, steps: d.steps.map((s, j) => (j === i ? { ...s, text } : s)) });
    // On a phone the keyboard stays down while pictures are picked: the caret is only remembered for the next one.
    const next = Math.min(before.length + token.length, text.length);
    requestAnimationFrame(() => (window.matchMedia("(pointer: coarse)").matches ? field?.remember(next) : field?.focusAt(next)));
  };
  const q = query.trim().toLowerCase();
  const shown = (icons?.civ === d.civ ? icons.list : []).filter((x) => (q ? x.name.toLowerCase().includes(q) : x.group === group));

  // Import and export.
  const [importing, setImporting] = useState(false);
  const [pasted, setPasted] = useState("");
  const [importError, setImportError] = useState(false);
  const bring = (text: string) => {
    const next = parseImport(text);
    const dirty = d.title.trim() || d.steps.some((s) => s.text.trim());
    if (!next) return setImportError(true);
    if (dirty && !window.confirm(L.importReplace)) return;
    setImportError(false);
    setImporting(false);
    setPasted("");
    update({ ...next, civ: next.civ || d.civ });
  };
  const download = () => {
    const file = toOverlayFile(d, civs.find((c) => c.code === d.civ)?.label ?? d.civ);
    const url = URL.createObjectURL(new Blob([JSON.stringify(file, null, 2)], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `${(d.title.trim() || "build").replace(/[^\p{L}\p{N}]+/gu, "-").slice(0, 60)}.bo`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const save = () =>
    start(async () => {
      const res = await saveBuild(d, id);
      if (!res.ok) return setState({ kind: "error", error: res.error });
      try {
        window.localStorage.removeItem(KEY);
      } catch {
        /* private mode */
      }
      setState({ kind: "saved", id: res.id });
      if (!id) router.replace(`/aoe4/builds/editeur?id=${res.id}`);
    });
  const remove = () => {
    if (!id || !window.confirm(L.confirmDelete)) return;
    start(async () => {
      await deleteBuild(id);
      router.replace("/aoe4/builds/editeur");
      router.refresh();
    });
  };
  const error = state.kind === "error" ? L[`error${state.error[0].toUpperCase()}${state.error.slice(1)}` as keyof BuildEditorLabels] ?? L.errorInvalid : null;
  const ready = d.title.trim() && d.civ && d.steps.some((s) => s.text.trim() || s.villagers);
  // Why "Save" is off, said next to it (the button was greyed with no word, 23/12).
  const missing = [!d.title.trim() && L.needName, !d.civ && L.needCiv, !d.steps.some((s) => s.text.trim() || s.villagers) && L.needStep].filter(Boolean).join(", ");
  const menuItem = "flex min-h-10 w-full items-center px-3 text-left text-sm hover:bg-muted disabled:opacity-40";

  return (
    <div className="space-y-4">
      {d.remixOf ? <p className="text-sm text-muted-foreground">{L.copyOf.replace("{title}", d.remixOf.title)}</p> : null}
      <div className="grid gap-3 rounded-xl border border-border bg-card p-4 sm:grid-cols-2 sm:p-5">
        <label className="space-y-1.5 sm:col-span-2">
          <span className="text-sm font-semibold">{L.name}</span>
          <input className={input} value={d.title} maxLength={80} onChange={(e) => update({ ...d, title: e.target.value })} />
        </label>
        <label className="space-y-1.5">
          <span className="text-sm font-semibold">{L.civ}</span>
          <select className={input} value={d.civ} onChange={(e) => update({ ...d, civ: e.target.value })}>
            <option value="">{L.pickCiv}</option>
            {civs.map((c) => <option key={c.code} value={c.code}>{c.label}</option>)}
          </select>
        </label>
        <label className="space-y-1.5">
          <span className="text-sm font-semibold">{L.style}</span>
          <select className={input} value={d.strategy} onChange={(e) => update({ ...d, strategy: e.target.value })}>
            <option value="">{L.noStyle}</option>
            {STRATEGIES.map((s) => <option key={s} value={s}>{strategies[s] ?? s}</option>)}
          </select>
        </label>
        <label className="space-y-1.5 sm:col-span-2">
          <span className="text-sm font-semibold">{L.description}</span>
          <textarea className={cn(input, "min-h-20")} value={d.description} maxLength={600} onChange={(e) => update({ ...d, description: e.target.value })} />
        </label>
        <label className="space-y-1.5 sm:col-span-2">
          <span className="text-sm font-semibold">{L.video}</span>
          <input className={input} type="url" inputMode="url" placeholder="https://youtu.be/…" value={d.video} maxLength={120} onChange={(e) => update({ ...d, video: e.target.value })} />
          <span className="block text-xs text-muted-foreground">{L.videoHint}</span>
        </label>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <h2 className="mr-auto text-lg font-semibold">{L.steps}</h2>
        <button type="button" aria-expanded={importing} onClick={() => setImporting(!importing)} className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-border px-3 text-sm font-semibold hover:border-info">
          <Upload className="size-4" aria-hidden />
          {L.import}
        </button>
        <button type="button" disabled={!ready} onClick={download} className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-border px-3 text-sm font-semibold hover:border-info disabled:opacity-40">
          <Download className="size-4" aria-hidden />
          {L.export}
        </button>
      </div>
      {importing ? (
        <div className="space-y-3 rounded-xl border border-border bg-card p-3 sm:p-4">
          <label className="block space-y-1.5">
            <span className="text-sm font-semibold">{L.importFile}</span>
            <input
              type="file"
              accept=".json,.bo,application/json"
              className="block w-full text-sm file:mr-3 file:min-h-10 file:rounded-lg file:border-0 file:bg-muted file:px-3 file:text-sm file:font-semibold"
              onChange={(e) => {
                const file = e.target.files?.[0];
                // A build is a few kilobytes: anything bigger is not one.
                if (file && file.size < 500_000) void file.text().then(bring);
                else if (file) setImportError(true);
                e.target.value = "";
              }}
            />
          </label>
          <label className="block space-y-1.5">
            <span className="text-sm font-semibold">{L.importPaste}</span>
            <textarea className={cn(input, "min-h-20 font-mono text-xs sm:text-xs")} value={pasted} onChange={(e) => setPasted(e.target.value)} />
          </label>
          <button type="button" disabled={!pasted.trim()} onClick={() => bring(pasted)} className="inline-flex min-h-10 items-center rounded-lg bg-brand px-3 text-sm font-semibold text-on-brand disabled:opacity-40">{L.importPasteGo}</button>
          {importError ? <p role="alert" className="text-sm text-danger">{L.importBad}</p> : null}
        </div>
      ) : null}

      <div className="rounded-xl border border-border bg-card p-2 sm:p-3">
        <div className={cn(ROW, "hidden px-1 pb-1 text-center text-xs text-muted-foreground sm:grid")} aria-hidden>
          <span>{L.time}</span>
          <span>{L.villagers}</span>
          {RES.map(([k, tone]) => <span key={k} className={cn("font-semibold", tone)}>{L[k]}</span>)}
          <span className="text-left">{L.what}</span>
          <span />
        </div>
        <ol ref={list} className="divide-y divide-border">
          {d.steps.map((s, i) => (
            <li key={i} data-step={i} data-motion="1" className="px-1 py-2">
              {i === 0 || d.steps[i - 1].age !== s.age ? <p className="pb-1.5 text-xs font-semibold uppercase tracking-wide text-brand-text">{ages[s.age]}</p> : null}
              <div className={ROW}>
                <input aria-label={`${L.stepN.replace("{n}", String(i + 1))} · ${L.time}`} data-field="time" className={small} inputMode="numeric" placeholder="0:00" value={s.time} maxLength={5} onKeyDown={onKey(i, "time")} onChange={(e) => setStep(i, { time: e.target.value.replace(/[^\d:]/g, "") })} />
                <input aria-label={L.villagers} data-field="villagers" className={small} inputMode="numeric" placeholder={L.villagers} value={s.villagers} maxLength={3} onKeyDown={onKey(i, "villagers")} onChange={(e) => setStep(i, { villagers: e.target.value.replace(/\D/g, "") })} />
                {RES.map(([k, tone]) => (
                  <input key={k} aria-label={L[k]} data-field={k} className={cn(small, s[k] && tone, s[k] && "font-semibold")} inputMode="numeric" placeholder={L[k]} value={s[k]} maxLength={3} onKeyDown={onKey(i, k)} onChange={(e) => setStep(i, { [k]: e.target.value.replace(/\D/g, "") })} />
                ))}
                <div className="col-span-6 min-w-0 sm:col-span-1">
                  <StepText
                    handle={(h) => {
                      fields.current[i] = h;
                    }}
                    label={L.what}
                    placeholder={L.whatPlaceholder}
                    className={cn(input, "py-1.5 leading-7")}
                    value={s.text}
                    icons={d.icons ?? NO_ICONS}
                    maxLength={500}
                    onKeyDown={onKey(i, "text")}
                    onChange={(text) => setStep(i, { text })}
                  />
                </div>
                <div className="col-span-6 flex items-center justify-end sm:col-span-1">
                  <button type="button" aria-label={L.icons} title={L.icons} aria-expanded={picker === i} onClick={() => setPicker(picker === i ? null : i)} className={cn(iconBtn, picker === i && "bg-muted text-foreground")}>
                    <ImagePlus className="size-4" aria-hidden />
                  </button>
                  <button type="button" aria-label={L.addBelow} title={L.addBelow} disabled={d.steps.length >= MAX_STEPS} onClick={() => add(i)} className={cn(iconBtn, "text-brand-text")}>
                    <Plus className="size-5" aria-hidden />
                  </button>
                  <details className="relative">
                    <summary aria-label={L.more} title={L.more} className={cn(iconBtn, "cursor-pointer list-none [&::-webkit-details-marker]:hidden")}>
                      <MoreHorizontal className="size-4" aria-hidden />
                    </summary>
                    <div className="absolute right-0 z-[var(--z-popover)] mt-1 w-56 overflow-hidden rounded-lg border border-border bg-popover py-1 shadow-md" onClick={(e) => (e.currentTarget.parentElement as HTMLDetailsElement).removeAttribute("open")}>
                      <button type="button" className={menuItem} disabled={s.age >= 4} onClick={() => shiftAge(i, 1)}>{L.nextAge}</button>
                      <button type="button" className={menuItem} disabled={s.age <= 1} onClick={() => shiftAge(i, -1)}>{L.prevAge}</button>
                      <button type="button" className={menuItem} disabled={d.steps.length >= MAX_STEPS} onClick={() => add(i, true)}>{L.duplicate}</button>
                      <button type="button" className={menuItem} disabled={i === 0} onClick={() => move(i, -1)}>{L.up}</button>
                      <button type="button" className={menuItem} disabled={i === d.steps.length - 1} onClick={() => move(i, 1)}>{L.down}</button>
                      <button type="button" className={cn(menuItem, "text-danger")} disabled={d.steps.length === 1} onClick={() => update({ ...d, steps: d.steps.filter((_, j) => j !== i) })}>
                        <Trash2 className="mr-2 size-4" aria-hidden />
                        {L.remove}
                      </button>
                    </div>
                  </details>
                </div>
              </div>
              {picker === i ? (
                <div className="mt-2 space-y-2 rounded-lg border border-border bg-background p-2">
                  {!d.civ ? (
                    <p className="text-sm text-muted-foreground">{L.iconsPickCiv}</p>
                  ) : (
                    <>
                      <input type="search" aria-label={L.iconsSearch} placeholder={L.iconsSearch} className={cn(input, "py-1.5")} value={query} onChange={(e) => setQuery(e.target.value)} />
                      {q ? null : (
                        <div className="flex gap-1 overflow-x-auto" role="tablist">
                          {GROUPS.map((g) => (
                            <button key={g} type="button" role="tab" aria-selected={group === g} onClick={() => setGroup(g)} className={cn("min-h-9 shrink-0 rounded-md px-3 text-sm font-semibold", group === g ? "bg-brand/15 text-brand-text" : "text-muted-foreground hover:bg-muted")}>
                              {L[`icons${g[0].toUpperCase()}${g.slice(1)}` as "iconsUnits"]}
                            </button>
                          ))}
                        </div>
                      )}
                      {icons?.civ !== d.civ ? (
                        <p className="text-sm text-muted-foreground">{L.iconsLoading}</p>
                      ) : shown.length ? (
                        <div className="grid max-h-56 grid-cols-[repeat(auto-fill,minmax(2.75rem,1fr))] gap-1 overflow-y-auto">
                          {shown.map((x) => (
                            <button key={x.group + x.name} type="button" title={x.name} aria-label={x.name} onClick={() => insert(i, x)} className="grid size-11 place-items-center rounded-md hover:bg-muted">
                              {/* eslint-disable-next-line @next/next/no-img-element -- 32 px game pictures from data.aoe4world */}
                              <img src={iconUrl(x.path)} alt="" width={32} height={32} loading="lazy" className="size-8 rounded" />
                            </button>
                          ))}
                        </div>
                      ) : (
                        <p className="text-sm text-muted-foreground">{L.iconsNone}</p>
                      )}
                    </>
                  )}
                </div>
              ) : null}
            </li>
          ))}
        </ol>
      </div>
      <button type="button" disabled={d.steps.length >= MAX_STEPS} onClick={() => add(d.steps.length - 1)} className="inline-flex min-h-12 w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-brand/50 bg-brand/5 text-sm font-semibold text-brand-text hover:border-brand disabled:opacity-40">
        <Plus className="size-5" aria-hidden />
        {L.addStep}
      </button>
      <p className="hidden text-xs text-muted-foreground md:block">{L.keys}</p>

      <div className="sticky bottom-20 z-10 space-y-2 rounded-xl border border-border bg-card/95 p-3 shadow-sm backdrop-blur md:bottom-3">
        {error ? <p role="alert" className="text-sm text-danger">{error}</p> : null}
        {!signedIn ? (
          <p className="text-sm">
            {L.errorSignin} <Link href="/compte" className="font-semibold text-info-text underline underline-offset-4">→</Link>
            <span className="block text-xs text-muted-foreground">{L.localDraft}</span>
          </p>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            {missing ? (
              <button type="button" onClick={() => setNeedsOpen((o) => !o)} aria-expanded={needsOpen} className={`min-w-0 flex-1 basis-40 text-left text-xs text-muted-foreground ${needsOpen ? "" : "truncate"}`}>
                {L.needs.replace("{what}", missing)}
              </button>
            ) : null}
            <button type="button" disabled={!ready || pending} onClick={save} className={`inline-flex min-h-11 ${missing ? "flex-none" : "flex-1"} items-center justify-center gap-1.5 rounded-lg bg-brand px-4 text-sm font-semibold text-on-brand hover:opacity-90 disabled:opacity-50 sm:${missing ? "flex-none" : "flex-1"}`}>
              {state.kind === "saved" ? <Check className="size-4" aria-hidden /> : null}
              {state.kind === "saved" ? L.saved : L.save}
            </button>
            {id ? (
              <>
                <Link href={`/aoe4/builds/${id}`} className="inline-flex min-h-11 items-center rounded-lg border border-border px-3 text-sm font-semibold hover:border-info">{L.view}</Link>
                <button type="button" disabled={pending} onClick={remove} className="ml-auto inline-flex min-h-11 items-center gap-1.5 rounded-lg px-3 text-sm text-danger hover:bg-danger/10">
                  <Trash2 className="size-4" aria-hidden />
                  {L.delete}
                </button>
              </>
            ) : null}
          </div>
        )}
      </div>
    </div>
  );
}
