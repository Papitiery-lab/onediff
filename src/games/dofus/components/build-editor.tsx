"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { ChevronDown, Mars, Search, Swords, Venus, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "@/components/common/toaster";
import { CopyButton } from "@/components/common/copy-button";
import { Link, useRouter } from "@/i18n/navigation";
import { SectionTitle } from "@/components/common/section-title";
import { CharacterStage, SheetPassives, SheetStats, SheetTotals } from "./character-sheet";
import { ClassPicker, SegmentedButtons } from "./ui";
import { className as classLabel, itemName, typeLabel, type Catalog } from "../catalog-lite";
import { CAP_KEYS, EXO_KEYS, canExo, withExo, computeBuild, decodeBuild, encodeBuild, fitsSlot, fold, itemIcon, newBuild, parseItemList, slotsFor, type Build, type CapKey, type Item, type Roll, type SlotId } from "../model";
import { useBuilds, newId } from "./my-data";
import { useCatalog } from "./use-catalog";
import { EffectList, StatIcon } from "./stat-icon";

type Lang = "fr" | "en";
const CAP_LABEL: Record<CapKey, string> = { vit: "vit", wis: "wis", str: "str", int: "int", cha: "cha", agi: "agi" };
const FIELD = "h-10 w-full rounded-lg border border-border bg-background px-3 text-sm";

/** The effect lines shown under an item in the picker: the few that matter most in PvP come first. */
const FIRST = [12, 8, 31, 28, 34, 63, 37, 17, 16, 75, 39, 64, 50, 26, 59, 9];
function KeyLines({ it, cat, lang }: { it: Item; cat: Catalog; lang: Lang }) {
  const rank = (id: number) => (FIRST.includes(id) ? FIRST.indexOf(id) : 99);
  const first = [...it.f].sort((a, b) => rank(a[0]) - rank(b[0])).filter((e) => e[0] !== 98 && (e[1] !== 0 || e[2] !== 0)).slice(0, 4);
  return <EffectList inline meta={cat.meta} effects={first} lang={lang} />;
}

export function BuildEditor() {
  const t = useTranslations("Dofus");
  const lang = useLocale() as Lang;
  const cat = useCatalog();
  const router = useRouter();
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
      else {
        slots[s] = id;
        // One place for both in the game: the last one chosen stays.
        if (s === "pet") delete slots.mount;
        if (s === "mount") delete slots.pet;
      }
      return { ...b, slots, exo: withExo(b.exo, s, null) };
    });

  const toggleSlot = (s: SlotId) => {
    const closing = open === s;
    setOpen(closing ? null : s);
    setQ("");
    if (!closing) requestAnimationFrame(() => picker.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }));
  };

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
    return next;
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
  const sex = build.sex ?? "m";
  const worn = open && build.slots[open] != null ? cat.itemById.get(build.slots[open] as number) : undefined;

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_400px]">
      <div className="min-w-0 space-y-6 lg:col-start-1 lg:row-start-1">
        <section aria-label={t("equipment")} className="space-y-3">
          <CharacterStage build={build} cat={cat} open={open} onOpen={toggleSlot} sex={sex} symbol={cls?.img}>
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
                <input type="number" inputMode="numeric" min={1} max={200} value={build.level} onChange={(e) => patch({ level: Math.min(200, Math.max(1, Number(e.target.value) || 1)) })} className="h-11 w-full rounded-lg border border-border bg-background/75 px-1 pt-3 text-center font-semibold tabular-nums [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none" />
              </label>
              <div role="group" aria-label={t("sexLabel")} className="flex h-11 rounded-lg border border-border bg-background/75 p-0.5">
                {(["m", "f"] as const).map((v) => (
                  <button key={v} type="button" aria-pressed={sex === v} aria-label={t(v === "m" ? "sexM" : "sexF")} title={t(v === "m" ? "sexM" : "sexF")} onClick={() => patch({ sex: v })} className={cn("grid w-9 place-items-center rounded-md", sex === v ? "bg-brand text-on-brand" : "text-muted-foreground hover:text-foreground")}>
                    {v === "m" ? <Mars className="size-4" aria-hidden /> : <Venus className="size-4" aria-hidden />}
                  </button>
                ))}
              </div>
            </div>
            {classOpen && (
              <div className="mt-2 rounded-xl border border-border bg-background p-2">
                <ClassPicker label={t("class")} classes={classOpts} value={build.cls} allowNone noneLabel={t("anyClass")} onChange={(v) => { patch({ cls: v }); setClassOpen(false); }} />
              </div>
            )}
          </CharacterStage>

          {open && (
            <div ref={picker} className="scroll-mt-28 space-y-3 rounded-xl border border-brand/50 bg-card p-3">
              {(open === "pet" || open === "mount") && (
                <SegmentedButtons label={t("petOrMount")} value={open} onChange={(v) => setOpen(v)} items={[{ id: "pet" as const, label: t("slotPet") }, { id: "mount" as const, label: t("slotMount") }]} />
              )}
              {worn && (
                <div className="grid grid-cols-[44px_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 rounded-lg bg-muted/60 p-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={itemIcon(worn.ic)} alt="" width={44} height={44} className="size-11 shrink-0 object-contain" />
                  <p className="truncate text-sm font-semibold">{itemName(worn, lang)}</p>
                  <button type="button" onClick={() => setSlot(open)} className="flex h-10 shrink-0 items-center gap-1.5 rounded-lg border border-border px-3 text-sm hover:bg-muted">
                    <X className="size-3.5" aria-hidden /> {t("remove")}
                  </button>
                  <div className="col-span-3 text-xs text-muted-foreground"><KeyLines it={worn} cat={cat} lang={lang} /></div>
                </div>
              )}
              {worn && EXO_KEYS.some((k) => canExo(worn, k)) && (
                <div className="space-y-1.5">
                  <p className="text-sm font-medium">{t("exoTitle")}</p>
                  <div role="group" aria-label={t("exoTitle")} className="flex flex-wrap gap-2">
                    {EXO_KEYS.map((k) => {
                      const on = build.exo?.[open] === k && canExo(worn, k);
                      const own = !canExo(worn, k);
                      return (
                        <button key={k} type="button" aria-pressed={on} disabled={own} title={own ? t("exoOwn") : undefined} onClick={() => patch({ exo: withExo(build.exo, open, on ? null : k) })} className={cn("inline-flex h-10 min-w-16 items-center justify-center gap-1.5 rounded-lg border px-3 text-sm font-semibold disabled:opacity-40", on ? "border-brand bg-brand/20 ring-1 ring-brand" : "border-border hover:border-brand/60")}>
                          <StatIcon k={k} className="size-5" /> +1 {t(`stat.${k}` as "stat.ap")}
                        </button>
                      );
                    })}
                  </div>
                  <p className="text-xs text-muted-foreground">{t("exoHint")}</p>
                </div>
              )}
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
                        <span className="mt-0.5 block text-[11px] text-muted-foreground"><KeyLines it={it} cat={cat} lang={lang} /></span>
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
        <div className="sticky top-[var(--page-bar-top,4rem)] z-10 -mx-4 flex items-center gap-2.5 border-b border-border bg-background/95 px-4 py-2 backdrop-blur-md lg:hidden" aria-live="polite">
          {(["ap", "mp", "range", "vit", "crit"] as const).map((k) => (
            <span key={k} className="flex flex-col-reverse text-center">
              <span className="text-[11px] leading-tight text-muted-foreground">{k === "crit" ? t("critShort") : t(`stat.${k}` as "stat.ap")}</span> <b className="flex items-center justify-center gap-0.5 leading-tight whitespace-nowrap tabular-nums"><StatIcon k={k} className="size-3.5" />{result.stats[k]}{k === "crit" ? "%" : ""}</b>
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
          <button type="button" onClick={() => router.push(`/dofus/poutch?b=${save().id}`)} className="flex h-10 items-center gap-2 rounded-lg border border-brand px-3 text-sm font-semibold hover:bg-brand/10">
            <Swords className="size-4" aria-hidden /> {t("poutchTest")}
          </button>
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
          {weapon?.w && (
            <p className="text-sm">
              <span className="font-medium">{itemName(weapon, lang)}</span> · {t("weaponLine", { ap: weapon.w.ap, min: weapon.w.r[0], max: weapon.w.r[1], crit: weapon.w.c })}
            </p>
          )}
          <div className="hidden lg:block"><SheetTotals stats={result.stats} /></div>
          <SheetStats stats={result.stats} />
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
        <section className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,280px)]">
          <input value={build.name} onChange={(e) => patch({ name: e.target.value.slice(0, 60) })} placeholder={t("buildNamePlaceholder")} aria-label={t("buildName")} className={cn(FIELD, "h-12 text-base text-foreground")} />
          <SegmentedButtons label={t("roll")} value={build.roll} onChange={(r) => patch({ roll: r })} items={(["max", "avg", "min"] as Roll[]).map((r) => ({ id: r, label: t(`rolls.${r}` as "rolls.max") }))} />
        </section>
        <SheetPassives build={build} cat={cat} />
        <section className="space-y-3 rounded-xl border border-border bg-card p-4">
          <SectionTitle>{t("characteristics")}</SectionTitle>
          <p className="text-sm text-muted-foreground">{t("pointsHelp")}</p>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
            {CAP_KEYS.map((k) => (
              <label key={k} className="space-y-1 text-xs font-medium text-muted-foreground">
                <span className="flex items-center gap-1.5"><StatIcon k={CAP_LABEL[k]} />{t(`stat.${CAP_LABEL[k]}` as "stat.vit")}</span>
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
