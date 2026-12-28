"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Check, CheckCheck, ChevronDown, Minus, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { Link } from "@/i18n/navigation";
import { CopyButton } from "@/components/common/copy-button";
import { FoldSection } from "@/components/common/fold-section";
import { SectionTitle } from "@/components/common/section-title";
import { className as classLabel, itemName } from "../catalog-lite";
import { MAX_HAVE, ingredientsOf, missingText, withDone, withHave, workOf, type Craft, type Need, type Recipes } from "../craft";
import { fold, itemIcon } from "../model";
import { useBuilds } from "./my-data";
import { useCatalog } from "./use-catalog";

type Lang = "fr" | "en";

const FIRST = 20;

/** The recipes (about 320 KB), loaded by this page only. */
function useRecipes(): Recipes | null {
  const [r, setR] = useState<Recipes | null>(null);
  useEffect(() => {
    let live = true;
    void import("../data/recipes.json").then((m) => live && setR(m.default as unknown as Recipes));
    return () => {
      live = false;
    };
  }, []);
  return r;
}

/** The workshop: every resource a saved build asks for, and how many of each the player already has. */
export function CraftWorkshop() {
  const t = useTranslations("Dofus");
  const lang = useLocale() as Lang;
  const L = lang === "en" ? 1 : 0;
  const cat = useCatalog();
  const recipes = useRecipes();
  const [saved, update, ready] = useBuilds();
  const [id, setId] = useState("");
  const [only, setOnly] = useState(false);
  const [q, setQ] = useState("");
  const [all, setAll] = useState(false);

  // The page stays alive when the player leaves it: coming back with another address must open the other build.
  const started = useRef<string | null>(null);
  useEffect(() => {
    if (!ready || started.current === window.location.search) return;
    const wanted = new URLSearchParams(window.location.search).get("b");
    // A build saved on another device arrives a moment later, with the account's list: this runs again then.
    started.current = !wanted || saved.some((b) => b.id === wanted) ? window.location.search : null;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (wanted) setId(wanted);
  }, [ready, saved]);
  const build = saved.find((b) => b.id === id) ?? saved[0];

  // Changes show at once and are saved a moment later, so that ten taps on "+" make one save.
  const [draft, setDraft] = useState<{ id: string; craft: Craft } | null>(null);
  const waiting = useRef<{ id: string; craft: Craft } | null>(null);
  // `update` is a new function at each render: held here so that saving waits for the player's pause, not for the next render.
  const store = useRef(update);
  useEffect(() => {
    store.current = update;
  });
  const flush = useCallback(() => {
    const w = waiting.current;
    if (!w) return;
    waiting.current = null;
    store.current((cur) => cur.map((b) => (b.id === w.id ? { ...b, craft: w.craft, at: new Date().toISOString() } : b)));
    setDraft(null);
  }, []);
  useEffect(() => {
    if (!draft) return;
    const timer = setTimeout(flush, 700);
    return () => clearTimeout(timer);
  }, [draft, flush]);
  useEffect(() => {
    window.addEventListener("pagehide", flush);
    return () => {
      window.removeEventListener("pagehide", flush);
      flush();
    };
  }, [flush]);
  const craft = build && draft?.id === build.id ? draft.craft : build?.craft;
  const change = (fn: (c: Craft | undefined) => Craft) => {
    if (!build) return;
    const next = { id: build.id, craft: fn(waiting.current?.id === build.id ? waiting.current.craft : build.craft) };
    waiting.current = next;
    setDraft(next);
  };

  const work = useMemo(() => (build && recipes ? workOf({ slots: build.slots, craft }, recipes) : null), [build, craft, recipes]);

  if (!cat || !recipes || !ready) return <p className="animate-pulse text-muted-foreground">{t("loading")}</p>;
  if (!build || !work) {
    return (
      <div className="mx-auto max-w-3xl space-y-4 rounded-xl border border-dashed border-border p-6">
        <p>{t("craftNone")}</p>
        <Link href="/dofus/la-forge" className="btn-press inline-flex h-11 items-center bg-brand px-4 font-bold text-on-brand">{t("craftNoneDo")}</Link>
      </div>
    );
  }

  const nameOf = (x: number) => { const it = cat.itemById.get(x); return it ? itemName(it, lang) : (recipes.things[x]?.[L] ?? String(x)); };
  const iconOf = (x: number) => itemIcon(cat.itemById.get(x)?.ic ?? recipes.things[x]?.[2] ?? 0);
  // Who asks for a resource: the items of the build still to craft, then the ingredients crafted on the way.
  const makers = [...work.items.filter((x) => !x.done).map((x) => x.id), ...work.needs.filter((x) => x.made && x.have < x.need).map((x) => x.id)];
  const askedBy = new Map<number, number[]>();
  for (const m of makers) for (const [x] of ingredientsOf(recipes, m)) askedBy.set(x, [...(askedBy.get(x) ?? []), m]);

  const shown = work.needs.filter((x) => (!only || x.have < x.need) && fold(nameOf(x.id)).includes(fold(q)));
  const groups = new Map<string, Need[]>();
  for (const x of shown) {
    const g = recipes.types[recipes.things[x.id][4]][L];
    groups.set(g, [...(groups.get(g) ?? []), x]);
  }
  const sorted = [...groups].sort((a, b) => a[0].localeCompare(b[0], lang)).map(([g, list]) => [g, list.sort((a, b) => nameOf(a.id).localeCompare(nameOf(b.id), lang))] as const);
  const total = work.needs.length;
  const allReady = total > 0 && work.ready === total;
  const cls = cat.classBySlug.get(build.cls);
  const craftable = work.items.filter((x) => x.job !== null);

  // Phones: the first groups, up to a couple of dozen lines, then a button for the others.
  const folded = new Set<string>();
  if (!all && !q) { let n = 0; for (const [g, list] of sorted) { if (n >= FIRST) folded.add(g); n += list.length; } }

  const row = (x: Need) => {
    const name = nameOf(x.id);
    const ok = x.have >= x.need;
    // On phones the number is typed: no room for the two buttons beside the name.
    const step = "hidden sm:grid size-11 shrink-0 place-items-center rounded-lg border border-border hover:border-brand disabled:opacity-40";
    return (
      <li key={x.id} className="flex items-center gap-x-2 border-t border-border py-1.5 first:border-t-0 sm:flex-wrap sm:gap-x-3 sm:gap-y-2 sm:py-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={iconOf(x.id)} alt="" width={40} height={40} loading="lazy" className="size-8 shrink-0 object-contain sm:size-10" />
        <div className="min-w-0 flex-1 sm:basis-40">
          <p className="flex items-center gap-1.5 text-sm leading-tight font-semibold">{name}{ok && <Check className="size-4 shrink-0 text-success" aria-hidden />}</p>
          <p className="text-xs text-muted-foreground max-sm:line-clamp-1">
            {x.made && <span className="font-semibold text-foreground">{t("craftMade", { job: recipes.jobs[recipes.recipes[x.id][0]][L] })}. </span>}
            {t("craftFor", { items: (askedBy.get(x.id) ?? []).map(nameOf).join(", ") })}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <button type="button" aria-label={t("craftLess", { name })} disabled={!x.have} onClick={() => change((c) => withHave(c, x.id, (c?.have?.[x.id] ?? 0) - 1))} className={step}><Minus className="size-4" aria-hidden /></button>
          <input
            type="text" inputMode="numeric" value={x.have || ""} placeholder="0" aria-label={t("craftOwn", { name })} maxLength={String(MAX_HAVE).length}
            onFocus={(e) => e.target.select()} onChange={(e) => change((c) => withHave(c, x.id, Number(e.target.value.replace(/\D/g, ""))))}
            className="h-11 w-12 rounded-lg border border-border bg-background px-1 sm:w-16 text-center text-base font-semibold tabular-nums"
          />
          <button type="button" aria-label={t("craftMore", { name })} onClick={() => change((c) => withHave(c, x.id, (c?.have?.[x.id] ?? 0) + 1))} className={step}><Plus className="size-4" aria-hidden /></button>
          <span className={cn("min-w-9 text-sm font-bold whitespace-nowrap tabular-nums sm:min-w-16 sm:px-1 sm:text-base", ok && "text-success")}>/ {x.need.toLocaleString(lang)}</span>
          <button type="button" aria-label={t("craftAllOf", { name })} disabled={ok} onClick={() => change((c) => withHave(c, x.id, x.need))} className="ml-auto inline-flex h-11 min-w-11 items-center justify-center gap-1.5 rounded-lg border border-border text-sm whitespace-nowrap hover:border-brand disabled:opacity-40 sm:px-3"><CheckCheck className="size-4" aria-hidden /><span className="max-sm:hidden">{t("craftAll")}</span></button>
        </div>
      </li>
    );
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="space-y-4 rounded-xl border border-border bg-card p-4">
        <label className="block space-y-1.5">
          <span className="text-sm font-medium">{t("craftPick")}</span>
          <select
            value={build.id}
            onChange={(e) => {
              flush();
              setId(e.target.value);
              window.history.replaceState(null, "", `${window.location.pathname}?b=${encodeURIComponent(e.target.value)}`);
              started.current = window.location.search;
            }}
            className="h-11 w-full rounded-lg border border-border bg-background px-2 text-base font-semibold"
          >
            {saved.map((b) => <option key={b.id} value={b.id}>{b.name || t("untitled")}</option>)}
          </select>
        </label>
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
          <span>{cls ? classLabel(cls, lang) : t("anyClass")}, {t("lvl", { n: build.level })}</span>
          <Link href={`/dofus/la-forge?b=${build.id}`} className="inline-flex min-h-8 items-center underline underline-offset-2">{t("poutchBackToBuild")}</Link>
        </p>
        {total > 0 ? (
          <div className="space-y-2" aria-live="polite">
            <p className="font-bold">{allReady ? t("craftAllReady") : t("craftReady", { ready: work.ready, total })}</p>
            <div className="h-3 overflow-hidden rounded-full bg-muted" aria-hidden><div className={cn("h-full rounded-full transition-[width]", allReady ? "bg-success" : "bg-brand")} style={{ width: `${(100 * work.ready) / total}%` }} /></div>
          </div>
        ) : <p>{work.items.length === 0 ? t("craftEmpty") : craftable.length === 0 ? t("craftNothing") : t("craftAllOwned")}</p>}
        <p className="text-sm text-muted-foreground">{t("craftSaved")}</p>
      </div>

      {work.items.length > 0 && (
        <FoldSection title={`${t("craftItems")} (${work.items.length})`}>
          <ul className="grid gap-2 sm:grid-cols-2">
            {work.items.map((x) => (
              <li key={x.id} className={cn("rounded-xl border border-border bg-card p-3", x.done && "border-success/50")}>
                <div className="flex items-center gap-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={iconOf(x.id)} alt="" width={44} height={44} loading="lazy" className="size-11 shrink-0 object-contain" />
                  <div className="min-w-0 flex-1">
                    <Link href={`/dofus/encyclopedie/objets/${x.id}`} className="text-sm font-semibold underline-offset-2 hover:underline">{nameOf(x.id)}{x.n > 1 && ` x${x.n}`}</Link>
                    <p className="text-xs text-muted-foreground">{x.job === null ? t("craftNoRecipe") : t("craftJob", { job: recipes.jobs[x.job][L], n: cat.itemById.get(x.id)?.l ?? 1 })}</p>
                  </div>
                  <label className="flex min-h-11 shrink-0 cursor-pointer items-center gap-2 text-sm">
                    <input type="checkbox" checked={x.done} onChange={() => change((c) => withDone(c, x.id))} className="size-5" aria-label={`${t("craftHave")} : ${nameOf(x.id)}`} />
                    <span aria-hidden>{t("craftHave")}</span>
                  </label>
                </div>
                {x.job !== null && (
                  <details className="group mt-1">
                    <summary className="flex min-h-9 cursor-pointer list-none items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><ChevronDown className="size-4 transition-transform group-open:rotate-180" aria-hidden />{t("craftRecipe")}</summary>
                    <ul className="space-y-1.5 pt-1">
                      {ingredientsOf(recipes, x.id).map(([g, n]) => (
                        <li key={g} className="flex items-center gap-2 text-sm">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={iconOf(g)} alt="" width={24} height={24} loading="lazy" className="size-6 shrink-0 object-contain" />
                          <span className="font-semibold tabular-nums">{n}</span> {nameOf(g)}
                        </li>
                      ))}
                    </ul>
                  </details>
                )}
              </li>
            ))}
          </ul>
        </FoldSection>
      )}

      {total > 0 && (
        <section className="space-y-3">
          <SectionTitle>{t("craftResources")}</SectionTitle>
          <div className="space-y-1">
            <label className="flex min-h-10 items-center gap-2 text-sm"><input type="checkbox" checked={!!craft?.split} onChange={(e) => { const split = e.target.checked; change((c) => ({ ...c, split })); }} className="size-4 shrink-0" />{t("craftSplit")}</label>
            <label className="flex min-h-10 items-center gap-2 text-sm"><input type="checkbox" checked={only} onChange={(e) => setOnly(e.target.checked)} className="size-4 shrink-0" />{t("craftOnlyMissing")}</label>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("craftSearch")} aria-label={t("craftSearch")} className="h-11 min-w-0 shrink-0 rounded-lg border border-border bg-background px-3 text-base sm:flex-1" />
            {!allReady && <CopyButton text={missingText(work.needs, nameOf)} label={t("craftCopy")} done={t("craftCopied")} className="h-11 justify-center px-4 text-sm" />}
          </div>
          {sorted.length === 0 && <p className="text-sm text-muted-foreground">{allReady && !q ? t("craftAllReady") : t("craftNoMatch")}</p>}
          {sorted.map(([g, list]) => (
            <div key={g} className={cn("rounded-xl border border-border bg-card px-3 pt-2 sm:px-4 sm:pt-3", folded.has(g) && "max-md:hidden")}>
              <h3 className="text-sm font-bold text-muted-foreground">{g}</h3>
              <ul>{list.map(row)}</ul>
            </div>
          ))}
          {folded.size > 0 && <button type="button" onClick={() => setAll(true)} className="h-11 w-full rounded-lg border border-border bg-card text-sm font-semibold hover:border-info md:hidden">{t("craftShowAll", { n: shown.length })}</button>}
        </section>
      )}
    </div>
  );
}
