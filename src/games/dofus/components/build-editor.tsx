"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Plus, Search, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "@/components/common/toaster";
import { CopyButton } from "@/components/common/copy-button";
import { Link } from "@/i18n/navigation";
import { SectionTitle } from "@/components/common/section-title";
import { ClassChip, ClassPicker, SegmentedButtons } from "./ui";
import { className as classLabel, effectLine, itemName, typeLabel, type Catalog } from "../catalog-lite";
import { CAP_KEYS, RES_CAP, SLOT_IDS, STAT_GROUPS, PERCENT_KEYS, computeBuild, decodeBuild, encodeBuild, fitsSlot, fold, itemIcon, newBuild, parseItemList, slotsFor, type Build, type CapKey, type Item, type Roll, type SlotId } from "../model";
import { useBuilds, newId } from "./my-data";
import { useCatalog } from "./use-catalog";

type Lang = "fr" | "en";
const CAP_LABEL: Record<CapKey, string> = { vit: "vit", wis: "wis", str: "str", int: "int", cha: "cha", agi: "agi" };
const FIELD = "h-10 w-full rounded-lg border border-border bg-background px-3 text-sm";

/** The effect lines shown under an item in the picker: the few that matter most in PvP come first. */
const FIRST = [12, 8, 31, 28, 34, 63, 37, 17, 16, 75, 39, 64, 50, 26, 59, 9];
function keyLines(it: Item, cat: Catalog, lang: Lang) {
  const rank = (id: number) => (FIRST.includes(id) ? FIRST.indexOf(id) : 99);
  return [...it.f].sort((a, b) => rank(a[0]) - rank(b[0])).filter((e) => e[1] !== 0 || e[2] !== 0).slice(0, 4).map((e) => effectLine(cat.meta, e, lang)).join(" · ");
}

export function BuildEditor() {
  const t = useTranslations("Dofus");
  const lang = useLocale() as Lang;
  const cat = useCatalog();
  const [saved, updateSaved, ready] = useBuilds();
  const [build, setBuild] = useState<Build>(() => newBuild("pending"));
  const [open, setOpen] = useState<SlotId | null>(null);
  const [classOpen, setClassOpen] = useState(false);
  const [q, setQ] = useState("");
  const [fitLevel, setFitLevel] = useState(true);
  const [listText, setListText] = useState("");
  const [unknown, setUnknown] = useState<string[]>([]);
  const started = useRef(false);
  const picker = useRef<HTMLDivElement>(null);

  // Opens what the address asks for, once the catalog and the saved builds are read: a shared build, a saved one, or an item to add.
  useEffect(() => {
    if (started.current || !cat || !ready) return;
    started.current = true;
    const p = new URLSearchParams(window.location.search);
    const share = p.get("partage");
    const mine = p.get("b");
    const add = Number(p.get("add"));
    const cls = p.get("classe") ?? "";
    let b: Build | null = null;
    if (share) b = decodeBuild(share, newId());
    else if (mine) b = saved.find((s) => s.id === mine) ?? null;
    let base: Build = b ?? { ...newBuild(newId()), name: "", cls: cat.classBySlug.has(cls) ? cls : "" };
    const item = add ? cat.itemById.get(add) : undefined;
    if (item) {
      const taken = base.slots;
      const free = slotsFor(item.k).find((s) => taken[s] == null);
      if (free) base = { ...base, slots: { ...base.slots, [free]: item.i } };
    }
    setBuild(base);
  }, [cat, ready, saved]);

  const result = useMemo(() => (cat ? computeBuild(build, cat.itemById, cat.setById, cat.classBySlug.get(build.cls)) : null), [cat, build]);
  const patch = (p: Partial<Build>) => setBuild((b) => ({ ...b, ...p }));
  const setSlot = (s: SlotId, id?: number) =>
    setBuild((b) => {
      const slots = { ...b.slots };
      if (id == null) delete slots[s];
      else slots[s] = id;
      return { ...b, slots };
    });

  const candidates = useMemo(() => {
    if (!cat || !open) return [];
    const needle = fold(q);
    return cat.items.filter((it) => fitsSlot(it, open) && (!fitLevel || it.l <= build.level) && (!needle || fold(it.n).includes(needle) || fold(it.e).includes(needle)));
  }, [cat, open, q, fitLevel, build.level]);

  const cls = cat?.classBySlug.get(build.cls);
  const classOpts = (cat?.classes ?? []).map((c) => ({ slug: c.s, name: classLabel(c, lang), img: c.img }));

  if (!cat || !result) return <p className="animate-pulse text-muted-foreground">{t("loading")}</p>;

  const save = () => {
    const now = new Date().toISOString();
    const id = saved.some((s) => s.id === build.id) || build.id !== "pending" ? build.id : newId();
    const next = { ...build, id, name: build.name.trim() || t("untitled"), at: now };
    setBuild(next);
    updateSaved((cur) => [next, ...cur.filter((x) => x.id !== id)].slice(0, 60));
    toast(t("saved"));
  };
  const fresh = () => {
    setBuild({ ...newBuild(newId()) });
    setOpen(null);
    window.history.replaceState(null, "", window.location.pathname);
  };
  const shareUrl = () => `${window.location.origin}${lang === "en" ? "/en" : ""}/dofus/constructeur?partage=${encodeBuild(build)}`;
  const importList = () => {
    const r = parseItemList(listText, cat.items);
    setBuild((b) => ({ ...b, slots: { ...b.slots, ...r.slots }, source: "list" }));
    setUnknown(r.unknown);
    toast(t("listDone", { n: Object.keys(r.slots).length }));
  };
  const weapon = build.slots.weapon != null ? cat.itemById.get(build.slots.weapon) : undefined;
  const show = (k: string) => {
    const v = result.stats[k];
    return v !== 0 || STAT_GROUPS[0].keys.includes(k);
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
      <div className="min-w-0 space-y-6 lg:col-start-1 lg:row-start-1">
        <section className="space-y-3 rounded-xl border border-border bg-card p-3 sm:p-4">
          <div className="grid grid-cols-[1fr_88px] gap-2 sm:grid-cols-[1fr_96px_minmax(0,260px)]">
            <input value={build.name} onChange={(e) => patch({ name: e.target.value.slice(0, 60) })} placeholder={t("buildNamePlaceholder")} aria-label={t("buildName")} className={cn(FIELD, "h-12 text-base text-foreground")} />
            <input type="number" min={1} max={200} value={build.level} onChange={(e) => patch({ level: Math.min(200, Math.max(1, Number(e.target.value) || 1)) })} aria-label={t("level")} title={t("level")} className={cn(FIELD, "h-12 text-center text-base text-foreground")} />
            <SegmentedButtons label={t("roll")} value={build.roll} onChange={(r) => patch({ roll: r })} items={(["max", "avg", "min"] as Roll[]).map((r) => ({ id: r, label: t(`rolls.${r}` as "rolls.max") }))} className="col-span-2 text-foreground sm:col-span-1" />
          </div>
          <ClassChip cls={cls ? { slug: cls.s, name: classLabel(cls, lang), img: cls.img } : undefined} empty={t("pickClass")} action={t("changeClass")} expanded={classOpen} onClick={() => setClassOpen((v) => !v)} />
          {classOpen && (
            <ClassPicker label={t("class")} classes={classOpts} value={build.cls} allowNone noneLabel={t("anyClass")} onChange={(v) => { patch({ cls: v }); setClassOpen(false); }} />
          )}
        </section>

        <section aria-label={t("equipment")} className="space-y-3">
          <SectionTitle hint={t("equipmentHint")}>{t("equipment")}</SectionTitle>
          <div className="grid grid-cols-4 gap-2 md:grid-cols-3 xl:grid-cols-4">
            {SLOT_IDS.map((s) => {
              const it = build.slots[s] != null ? cat.itemById.get(build.slots[s] as number) : undefined;
              const tooHigh = it && it.l > build.level;
              return (
                <div key={s} className={cn("relative flex min-h-[92px] items-stretch rounded-xl border bg-card md:min-h-[72px]", open === s ? "border-brand" : "border-border", tooHigh && "border-danger")}>
                  <button type="button" onClick={() => { setOpen(open === s ? null : s); setQ(""); if (open !== s) requestAnimationFrame(() => picker.current?.scrollIntoView({ behavior: "smooth", block: "nearest" })); }} aria-expanded={open === s} className="flex min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-xl p-1.5 text-center hover:bg-muted/50 md:flex-row md:justify-start md:gap-2 md:p-2 md:text-left">
                    {it ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={itemIcon(it.ic)} alt="" width={40} height={40} loading="lazy" className="size-11 shrink-0 rounded-md bg-muted object-contain md:size-10" />
                    ) : (
                      <span className="grid size-10 shrink-0 place-items-center rounded-md border border-dashed border-border text-muted-foreground">
                        <Plus className="size-4" aria-hidden />
                      </span>
                    )}
                    <span className="min-w-0 max-w-full">
                      <span className="block truncate text-[10px] tracking-wide text-muted-foreground uppercase md:text-[11px]">{t(`slots.${s}` as "slots.amulet")}</span>
                      <span className="block line-clamp-2 text-[11px] leading-tight font-medium md:truncate md:text-sm">{it ? itemName(it, lang) : t("empty")}</span>
                      {it && <span className="hidden text-[11px] text-muted-foreground md:block">{t("lvl", { n: it.l })}</span>}
                    </span>
                  </button>
                  {it && (
                    <button type="button" aria-label={t("remove")} onClick={() => setSlot(s)} className="absolute top-1 right-1 grid size-7 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground">
                      <X className="size-3.5" aria-hidden />
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          {open && (
            <div ref={picker} className="scroll-mt-28 space-y-3 rounded-xl border border-brand/50 bg-card p-3">
              <div className="flex flex-wrap items-center gap-3">
                <div className="relative min-w-48 flex-1">
                  <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
                  <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("searchItem")} aria-label={t("searchItem")} className={cn(FIELD, "pl-9")} />
                </div>
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={fitLevel} onChange={(e) => setFitLevel(e.target.checked)} /> {t("fitLevel", { n: build.level })}
                </label>
                <button type="button" onClick={() => setOpen(null)} className="h-10 rounded-lg border border-border px-3 text-sm hover:bg-muted">
                  {t("close")}
                </button>
              </div>
              <ul className="grid max-h-[420px] gap-1.5 overflow-y-auto sm:grid-cols-2">
                {candidates.slice(0, 60).map((it) => (
                  <li key={it.i}>
                    <button type="button" onClick={() => { setSlot(open, it.i); setOpen(null); }} className="flex w-full items-center gap-2 rounded-lg border border-border p-2 text-left hover:border-brand/60 hover:bg-muted/50">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={itemIcon(it.ic)} alt="" width={36} height={36} loading="lazy" className="size-9 shrink-0 rounded bg-muted object-contain" />
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-medium">{itemName(it, lang)}</span>
                        <span className="block text-[11px] text-muted-foreground">
                          {typeLabel(cat.meta, it.t, lang)} · {t("lvl", { n: it.l })}
                          {it.s ? ` · ${itemName(cat.setById.get(it.s) ?? { n: "", e: "" }, lang)}` : ""}
                        </span>
                        <span className="block truncate text-[11px] text-muted-foreground">{keyLines(it, cat, lang)}</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
              {candidates.length === 0 && <p className="text-sm text-muted-foreground">{t("noItem")}</p>}
              {candidates.length > 60 && <p className="text-xs text-muted-foreground">{t("refine", { n: candidates.length })}</p>}
            </div>
          )}
        </section>
      </div>

      <aside className="min-w-0 space-y-4 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:sticky lg:top-24 lg:self-start">
        <div className="sticky top-[var(--page-bar-top,4rem)] z-10 -mx-4 flex items-center gap-3 border-b border-border bg-background/95 px-4 py-2 backdrop-blur-md lg:hidden" aria-live="polite">
          {(["ap", "mp", "range", "vit"] as const).map((k) => (
            <span key={k} className="text-sm">
              <span className="text-muted-foreground">{t(`stat.${k}` as "stat.ap")}</span> <b className="tabular-nums">{result.stats[k]}</b>
            </span>
          ))}
          <button type="button" onClick={save} className="btn-press ml-auto h-9 bg-brand px-3 text-sm font-bold text-on-brand">
            {t("save")}
          </button>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={save} className="btn-press hidden h-10 flex-1 bg-brand px-4 font-bold text-on-brand lg:block">
            {t("save")}
          </button>
          <CopyButton text={shareUrl()} label={t("share")} done={t("shareDone")} className="h-10 px-3 text-sm" />
          <button type="button" onClick={fresh} className="h-10 rounded-lg border border-border px-3 text-sm hover:bg-muted">
            {t("newBuild")}
          </button>
        </div>
        <p className="text-xs text-muted-foreground">
          {t("savedHint")} <Link href="/dofus/builds" className="underline">{t("myBuilds")}</Link>
        </p>

        {result.warnings.length > 0 && (
          <ul className="space-y-1 rounded-lg border border-danger/50 bg-danger/10 p-3 text-sm">
            {result.warnings.map((w) => (
              <li key={w}>{t(`warn.${w}` as "warn.level")}</li>
            ))}
          </ul>
        )}

        <div className="space-y-4 rounded-xl border border-border bg-card p-4">
          {cls && (
            <div className="flex items-center gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={cls.img} alt="" width={40} height={40} loading="lazy" className="size-10 rounded-md bg-muted object-contain" />
              <p className="font-bold">{classLabel(cls, lang)}</p>
            </div>
          )}
          {weapon?.w && (
            <p className="text-sm">
              <span className="font-medium">{itemName(weapon, lang)}</span> · {t("weaponLine", { ap: weapon.w.ap, min: weapon.w.r[0], max: weapon.w.r[1], crit: weapon.w.c })}
            </p>
          )}
          {STAT_GROUPS.map((g) => {
            const keys = g.keys.filter(show);
            if (!keys.length) return null;
            return (
              <div key={g.id}>
                <h3 className="mb-1.5 text-xs font-semibold tracking-wide text-muted-foreground uppercase">{t(`groups.${g.id}` as "groups.main")}</h3>
                <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 text-sm">
                  {keys.map((k) => {
                    const v = result.stats[k];
                    const over = k.startsWith("res") && v > RES_CAP;
                    return (
                      <div key={k} className="contents">
                        <dt className="text-muted-foreground">{t(`stat.${k}` as "stat.ap")}</dt>
                        <dd className={cn("text-right font-semibold tabular-nums", v < 0 && "text-danger")} title={over ? t("capHint", { n: RES_CAP }) : undefined}>
                          {v}
                          {PERCENT_KEYS.has(k) ? " %" : ""}
                          {over ? " *" : ""}
                        </dd>
                      </div>
                    );
                  })}
                </dl>
              </div>
            );
          })}
          <p className="text-[11px] text-muted-foreground">{t("capNote", { n: RES_CAP })}</p>
        </div>

        {result.sets.some((s) => s.count >= 2) && (
          <div className="rounded-xl border border-border bg-card p-4">
            <h3 className="mb-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">{t("setBonuses")}</h3>
            <ul className="space-y-1 text-sm">
              {result.sets.filter((s) => s.count >= 2).map((s) => {
                const set = cat.setById.get(s.id);
                return (
                  <li key={s.id}>
                    <Link href={`/dofus/encyclopedie/panoplies/${s.id}`} className="font-medium underline-offset-2 hover:underline">
                      {set ? itemName(set, lang) : s.id}
                    </Link>{" "}
                    <span className="text-muted-foreground">({t("pieces", { n: s.count })})</span>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </aside>

      <div className="min-w-0 space-y-6 lg:col-start-1 lg:row-start-2">
        <section className="space-y-3 rounded-xl border border-border bg-card p-4">
          <SectionTitle>{t("characteristics")}</SectionTitle>
          <p className="text-sm text-muted-foreground">{t("pointsHelp")}</p>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
            {CAP_KEYS.map((k) => (
              <label key={k} className="space-y-1 text-xs font-medium text-muted-foreground">
                {t(`stat.${CAP_LABEL[k]}` as "stat.vit")}
                <input type="number" min={0} max={999} value={build.points[k] || ""} placeholder="0" onChange={(e) => patch({ points: { ...build.points, [k]: Math.min(999, Math.max(0, Math.floor(Number(e.target.value) || 0))) } })} className={cn(FIELD, "text-foreground")} />
              </label>
            ))}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={build.scrolls} onChange={(e) => patch({ scrolls: e.target.checked })} /> {t("scrolls")}
            </label>
            <span className={cn(result.warnings.includes("capital") && "font-semibold text-danger")}>{t("capital", { used: result.capital.used, total: result.capital.total })}</span>
          </div>
        </section>

        <details className="rounded-xl border border-border bg-card p-4">
          <summary className="cursor-pointer text-sm font-semibold">{t("importTitle")}</summary>
          <div className="mt-3 space-y-3">
            <p className="text-sm text-muted-foreground">{t("importHelp")}</p>
            <textarea value={listText} onChange={(e) => setListText(e.target.value)} rows={5} className="w-full rounded-lg border border-border bg-background p-3 text-sm" placeholder={t("importPlaceholder")} aria-label={t("importTitle")} />
            <button type="button" onClick={importList} disabled={!listText.trim()} className="btn-press h-10 bg-brand px-4 font-bold text-on-brand disabled:opacity-50">
              {t("importDo")}
            </button>
            {unknown.length > 0 && (
              <p className="text-sm text-danger">
                {t("importUnknown")} {unknown.join(", ")}
              </p>
            )}
          </div>
        </details>
      </div>

    </div>
  );
}
