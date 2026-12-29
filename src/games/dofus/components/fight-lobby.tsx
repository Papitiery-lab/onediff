"use client";

import { Fragment, useEffect, useRef, useState, type ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";
import { ChevronDown, Dices, Sparkles, Swords, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { className as classLabel, type Catalog } from "../catalog-lite";
import { buildName } from "../gallery";
import { newBuild, type Build } from "../model";
import { AnkamaCredit } from "./ankama-credit";
import { arenaFor, ARENAS } from "../poutch/arenas";
import { randomFoe, redrawn, resized, type AnyBuild, type Fighter, type Setup } from "../poutch/setup";
import { ArenaPicker, ArenaPlan } from "./arena-picker";
import { ClassFigure } from "./class-figure";
import { firstBuild, iconsOf, OFFICIAL, suits } from "./fight-builds";
import { SpellPicker, type BuildEditor } from "./fight-gear";
import { GLASS, ICON_BUTTON } from "./full-screen";
import { sampleFor } from "./gear-picker";
import { Dummy } from "./poutch-board";
import { StatIcon } from "./stat-icon";
import { ClassPicker } from "./ui";

/** How well the computer plays, from the kindest. */
const SKILLS = [0.5, 0.75, 1] as const;
const ELEMENTS = [["str", "earth"], ["int", "fire"], ["cha", "water"], ["agi", "air"]] as const;

/** What opens below its button may be out of sight. */
const reveal = (el: HTMLDivElement | null) => el?.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });

/** How many a side a Kolizeum fight can have. */
const SIZES = [1, 2, 3] as const;
/** A first fight: the character of the Poutch against someone drawn at random. */
export const newSetup = (me: Fighter, builds: ReadonlyMap<string, AnyBuild>, cat: Catalog, arena: number | null): Setup =>
  ({ seats: [me, randomFoe(OFFICIAL, cat.classes.map((c) => c.s), builds.get(me.buildId)?.level ?? 200, me.cls, Math.random)], arena: arena ?? ARENAS[0].id, skill: SKILLS[1] });

/** Where the training is chosen: the Poutch, or a Kolizeum fight with its players, its arena and the level of the computer. */
export function FightLobby({ mode, first, cat, builds, saved, onEdit, onPoutch, onStart, onClose }: {
  mode: "poutch" | "koli"; first: Setup; cat: Catalog; builds: ReadonlyMap<string, AnyBuild>; saved: AnyBuild[];
  onEdit: BuildEditor; onPoutch: () => void; onStart: (s: Setup) => void; onClose: () => void;
}) {
  const t = useTranslations("Dofus");
  const lang = useLocale() as "fr" | "en";
  const [koli, setKoli] = useState(mode === "koli");
  const [setup, setSetup] = useState(first);
  const [open, setOpen] = useState<number | "arena" | null>(null);
  /** The spells of the player, under its settings. */
  const [spells, setSpells] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const leave = useRef(onClose);
  useEffect(() => { leave.current = onClose; });
  useEffect(() => {
    const from = document.activeElement;
    // The fight behind is set aside for the keyboard and screen readers.
    const behind = [...(box.current?.parentElement?.children ?? [])].filter((x): x is HTMLElement => x instanceof HTMLElement && x !== box.current && !x.inert);
    for (const x of behind) x.inert = true;
    box.current?.focus();
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") leave.current(); };
    document.addEventListener("keydown", key);
    return () => { document.removeEventListener("keydown", key); for (const x of behind) x.inert = false; if (from instanceof HTMLElement && from.isConnected) from.focus({ preventScroll: true }); };
  }, []);
  const classes = cat.classes.map((c) => ({ slug: c.s, name: classLabel(c, lang), img: c.img }));
  const arena = ARENAS.find((a) => a.id === setup.arena) ?? null;
  const size = setup.seats.length / 2;
  const slugs = cat.classes.map((c) => c.s);
  const level = builds.get(setup.seats[0].buildId)?.level ?? 200;
  const change = (seat: number, f: Partial<Fighter>) => setSetup({ ...setup, seats: setup.seats.map((x, i) => (i === seat ? { ...x, ...f } : x)) });
  const chooseSize = (n: number) => { setKoli(true); if (n === size) return; setSetup({ ...resized(setup, n, OFFICIAL, slugs, level, Math.random), arena: arenaFor(setup.arena, n) }); setOpen(null); };
  const chooseClass = (who: number, cls: string) => { const b = builds.get(setup.seats[who].buildId); change(who, { cls, ...(setup.seats[who].buildId && !suits(b ?? null, cls) ? { buildId: firstBuild(cls, cat) } : {}) }); };
  const draw = () => setSetup(redrawn(setup, OFFICIAL, slugs, level, Math.random));
  const card = (on: boolean, pick: () => void, sign: ReactNode, name: string, text: string) => (
    <button type="button" aria-pressed={on} onClick={pick} className={cn("rounded-xl border-2 p-3 text-left sm:p-4", on ? "border-info bg-[#17305c]" : "border-white/15 bg-[#160d12]/90 hover:border-white/50")}>
      <span className="mb-1.5 flex h-9 items-center gap-1">{sign}</span>
      <b className="block sm:text-lg">{name}</b>
      <span className="block text-xs leading-snug text-foreground/80 sm:text-sm">{text}</span>
    </button>
  );
  const nameOf = (who: number) => t(who === 0 ? "poutchYou" : who % 2 ? "foe" : "koliMate");
  /** One player of a team: a line to touch, which opens its settings. */
  const member = (who: number) => {
    const f = setup.seats[who];
    const build = builds.get(f.buildId) ?? null;
    const info = cat.classBySlug.get(f.cls);
    const name = info ? classLabel(info, lang) : "";
    return (
      <button key={who} type="button" onClick={() => setOpen(open === who ? null : who)} aria-expanded={open === who} aria-label={`${nameOf(who)} : ${name}, ${t("koliChange")}`} className="flex min-h-16 w-full min-w-0 items-center gap-1.5 rounded-lg border border-white/20 px-1.5 py-1 text-left hover:border-white/50 aria-expanded:border-info sm:gap-3 sm:px-3">
        <ClassFigure cls={f.cls} sex={f.sex ?? "m"} icons={iconsOf(build, cat)} label="" className="h-14 w-9 shrink-0 sm:h-20 sm:w-16" />
        <span className="min-w-0 flex-1 leading-tight">{who % 2 === 0 && <span className={cn("block text-xs font-semibold", who ? "text-[#7fdcea]" : "text-info-text")}>{nameOf(who)}</span>}<b className="block truncate text-sm sm:text-base">{name}</b><span className="line-clamp-3 text-xs text-muted-foreground sm:line-clamp-2">{build ? buildName(build, lang) : t("poutchNoGear")}</span></span>
        <ChevronDown className={cn("size-4 shrink-0 transition-transform max-sm:hidden", open === who && "rotate-180")} aria-hidden />
      </button>
    );
  };
  const side = (foe: 0 | 1) => (
    <section aria-label={t(foe ? "koliTheirTeam" : "koliYourTeam")} className={cn("min-w-0 space-y-2 rounded-xl border bg-[#160d12]/90 p-2 sm:p-3", foe ? "border-danger/70" : "border-info/70")}>
      <div className="flex min-h-11 items-center justify-between gap-2">
        <h3 className={cn("text-sm font-bold sm:text-base", foe ? "text-[#ff9d8d]" : "text-info-text")}>{t(foe ? "koliTheirTeam" : "koliYourTeam")}</h3>
        {foe > 0 && <button type="button" onClick={draw} aria-label={t("koliDraw")} title={t("koliDraw")} className="flex h-11 min-w-11 items-center justify-center gap-2 rounded-lg border border-white/20 px-2 text-sm font-semibold hover:border-white/50"><Dices className="size-5" aria-hidden /><span className="max-sm:hidden">{t("koliDraw")}</span></button>}
      </div>
      {setup.seats.map((_, i) => i % 2 === foe && member(i))}
    </section>
  );
  const fighter = (who: 0 | 1) => {
    const f = setup.seats[who];
    const build = builds.get(f.buildId) ?? null;
    const info = cat.classBySlug.get(f.cls);
    const mine = who === 0;
    return (
      <section aria-label={t(mine ? "poutchYou" : "foe")} className={cn("min-w-0 rounded-xl border bg-[#160d12]/90 p-2.5 sm:p-3", mine ? "border-info/70" : "border-danger/70")}>
        <div className="flex min-h-11 items-center justify-between gap-2">
          <h3 className={cn("font-bold", mine ? "text-info-text" : "text-[#ff9d8d]")}>{t(mine ? "poutchYou" : "foe")}</h3>
          {!mine && <button type="button" onClick={draw} aria-label={t("koliDraw")} title={t("koliDraw")} className="flex h-11 min-w-11 items-center justify-center gap-2 rounded-lg border border-white/20 px-2 text-sm font-semibold hover:border-white/50"><Dices className="size-5" aria-hidden /><span className="max-sm:hidden">{t("koliDraw")}</span></button>}
        </div>
        <button type="button" onClick={() => setOpen(open === who ? null : who)} aria-expanded={open === who} aria-label={`${nameOf(who)} : ${info ? classLabel(info, lang) : ""}, ${t("koliChange")}`} className="group flex w-full flex-col items-center gap-2 rounded-lg text-center sm:flex-row sm:gap-3 sm:text-left">
          <ClassFigure cls={f.cls} sex={f.sex ?? "m"} icons={iconsOf(build, cat)} label="" className="h-28 w-24 shrink-0" />
          <span className="block w-full min-w-0 flex-1 space-y-2">
            <span className="block leading-tight"><b className="block truncate text-lg">{info ? classLabel(info, lang) : ""}</b><span className="line-clamp-2 min-h-[2lh] text-xs text-muted-foreground sm:min-h-0">{build ? buildName(build, lang) : t("poutchNoGear")}</span></span>
            <span className="flex h-11 w-full items-center justify-center gap-1.5 rounded-lg border border-white/25 px-2 text-sm font-semibold group-hover:border-white/50 group-aria-expanded:border-info">{t("koliChange")}<ChevronDown className={cn("size-4 shrink-0 transition-transform", open === who && "rotate-180")} aria-hidden /></span>
          </span>
        </button>
      </section>
    );
  };
  const editor = (who: number) => {
    const f = setup.seats[who];
    const mine = builds.get(f.buildId) ?? null;
    return (
      <div className={cn("space-y-3 rounded-xl border bg-[#160d12] p-3", who % 2 ? "border-danger/70" : "border-info/70")}>
        <ClassPicker names label={`${t("class")} : ${nameOf(who)}`} classes={classes} value={f.cls} onChange={(v) => chooseClass(who, v)} />
        <div className="grid grid-cols-4 gap-1.5">
          {ELEMENTS.map(([cap, el]) => {
            const b = sampleFor(OFFICIAL, f.cls, cap);
            return b && <button key={el} type="button" aria-pressed={f.buildId === b.id} title={buildName(b, lang)} onClick={() => change(who, { buildId: b.id })} className={cn("flex min-h-11 items-center justify-center gap-1.5 rounded-lg border px-1 text-xs", f.buildId === b.id ? "border-info bg-info/15 font-semibold" : "border-border hover:border-info/50")}><StatIcon k={cap} className="size-5" />{t(`poutchEl_${el}`)}</button>;
          })}
        </div>
        {saved.length > 0 && (
          <div className="space-y-1">
            <p className="text-sm font-semibold">{t("myBuilds")}</p>
            <div className="-mx-3 flex gap-2 overflow-x-auto px-3 pb-1 [scrollbar-width:none]">
              {[...saved].sort((a, b) => Number(b.cls === f.cls) - Number(a.cls === f.cls)).map((b) => {
                const of = b.cls ? cat.classBySlug.get(b.cls) : null;
                const on = f.buildId === b.id;
                return (
                  <button key={b.id} type="button" aria-pressed={on} onClick={() => change(who, { buildId: b.id, ...(b.cls ? { cls: b.cls } : {}) })} className={cn("flex min-h-14 w-48 shrink-0 items-center gap-2 rounded-lg border px-2 text-left", on ? "border-info bg-info/15" : "border-border hover:border-info/50")}>
                    <ClassFigure cls={b.cls || f.cls} sex={f.sex ?? "m"} icons={iconsOf(b, cat)} label="" className="h-12 w-9 shrink-0" />
                    <span className="min-w-0 leading-tight"><b className="block truncate text-sm">{b.name}</b><span className="block truncate text-xs text-muted-foreground">{[of && classLabel(of, lang), t("lvl", { n: b.level })].filter(Boolean).join(", ")}</span></span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
        {saved.length === 0 && <p className="text-xs text-muted-foreground">{t("koliNoBuilds")}</p>}
                <label className="block space-y-1 text-sm font-semibold">
          <span>{t("poutchAllGear")}</span>
          <select value={f.buildId} onChange={(e) => { const b = builds.get(e.target.value); change(who, { buildId: e.target.value, ...(b?.cls ? { cls: b.cls } : {}) }); }} className="h-11 w-full rounded-lg border border-border bg-background px-2 text-sm font-medium">
            <option value="">{t("poutchNoGear")}</option>
            {[...builds.values()].filter((b) => !OFFICIAL.some((o) => o.id === b.id) && !saved.some((o) => o.id === b.id)).map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            {saved.length > 0 && <optgroup label={t("myBuilds")}>{saved.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</optgroup>}
            <optgroup label={t("poutchOurBuilds")}>{OFFICIAL.filter((b) => !b.cls || b.cls === f.cls).map((b) => <option key={b.id} value={b.id}>{buildName(b, lang)}</option>)}</optgroup>
          </select>
        </label>
        {who === 0 && (
          <>
            <button type="button" onClick={() => setSpells(!spells)} aria-expanded={spells} className="flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-white/25 px-3 text-sm font-semibold hover:border-white/50 aria-expanded:border-info"><Sparkles className="size-4" aria-hidden />{t("spellsChange")}<ChevronDown className={cn("size-4 transition-transform", spells && "rotate-180")} aria-hidden /></button>
            {spells && <SpellPicker build={{ ...newBuild(""), ...(mine as Build | null), cls: f.cls, spells: !mine?.cls || mine.cls === f.cls ? mine?.spells : undefined }} name={mine ? buildName(mine, lang) : t("poutchNoGear")} cat={cat} onChange={(l) => onEdit(mine, f.cls, { spells: l }, "spells", (id) => setSetup((s) => ({ ...s, seats: s.seats.map((x, i) => (i === 0 ? { ...x, buildId: id } : x)) })))} />}
          </>
        )}
      </div>
    );
  };
  return (
    <div ref={box} tabIndex={-1} role="dialog" aria-label={t("koliChoose")} className="absolute inset-0 z-40 flex flex-col bg-[#0d0609]/95 outline-none">
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 pt-[max(0.5rem,env(safe-area-inset-top))] pb-4">
        <div className="mx-auto max-w-4xl space-y-3">
          <div className="flex items-center gap-3">
            <button type="button" onClick={onClose} aria-label={t("close")} title={t("close")} className={ICON_BUTTON}><X className="size-5" aria-hidden /></button>
            <h2 className="text-lg leading-tight font-bold sm:text-2xl">{t("koliChoose")}</h2>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:gap-3 md:grid-cols-4" role="group" aria-label={t("koliMode")}>
            {card(!koli, onPoutch, <svg viewBox="-22 -64 44 68" className="h-9" aria-hidden><Dummy x={0} y={0} hurt={null} /></svg>, "Poutch", t("koliPoutchText"))}
            {SIZES.map((n) => <Fragment key={n}>{card(koli && size === n, () => chooseSize(n), <>{Array.from({ length: n }, (_, i) => <i key={i} className={cn("size-3.5 rounded-full", i ? "bg-[#22b8cf]" : "bg-info")} />)}<Swords className="mx-0.5 size-5 text-[#ffd98a]" aria-hidden />{Array.from({ length: n }, (_, i) => <i key={i} className="size-3.5 rounded-full bg-danger" />)}</>, t(`koliMode_${n}`), t(`koliModeText_${n}`))}</Fragment>)}
          </div>
          {koli && (
            <>
              <div className="grid grid-cols-2 items-start gap-2 sm:gap-3">{size > 1 ? <>{side(0)}{side(1)}</> : <>{fighter(0)}{fighter(1)}</>}</div>
              {typeof open === "number" && <div key={open} ref={reveal} className="scroll-mt-2">{editor(open)}</div>}
              <div className="grid gap-2 sm:grid-cols-[1fr_auto] sm:gap-3">
                <div className={cn(GLASS, "flex flex-wrap items-center gap-1.5 p-1.5")} role="radiogroup" aria-label={t("koliSkill")}>
                  <span className="px-1.5 text-sm max-sm:w-full max-sm:pt-0.5 max-sm:font-semibold">{t("koliSkill")}</span>
                  {SKILLS.map((k, i) => <button key={k} type="button" role="radio" aria-checked={setup.skill === k} onClick={() => setSetup({ ...setup, skill: k })} className={cn("h-11 flex-1 rounded-lg px-2 text-sm font-semibold", setup.skill === k ? "bg-info text-white" : "bg-white/10 hover:bg-white/20")}>{t(`koliSkill_${i as 0 | 1 | 2}`)}</button>)}
                </div>
                <button type="button" onClick={() => setOpen(open === "arena" ? null : "arena")} aria-expanded={open === "arena"} className={cn(GLASS, "flex min-h-14 items-center gap-3 px-3 hover:border-white/50 aria-expanded:border-info")}>
                  <ArenaPlan arena={arena} className="h-11 w-14" /><b className="flex-1 text-left text-sm">{arena ? t("poutchArena", { n: arena.name }) : t("poutchTraining")}</b><ChevronDown className={cn("size-4 transition-transform", open === "arena" && "rotate-180")} aria-hidden />
                </button>
              </div>
              {open === "arena" && <div ref={reveal} className="scroll-mt-2"><ArenaPicker size={size} value={setup.arena} onChange={(id) => { setSetup({ ...setup, arena: id }); setOpen(null); }} /></div>}
              <p className="rounded-lg bg-mustard/15 px-3 py-2 text-xs">{t("koliNotPlayed")}</p>
              <AnkamaCredit />
            </>
          )}
        </div>
      </div>
      {koli && (
        <div className="border-t border-white/15 bg-[#160d12] px-3 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
          <button type="button" onClick={() => onStart(setup)} className="btn-press mx-auto flex h-13 w-full max-w-4xl items-center justify-center gap-2 bg-brand text-lg font-bold text-on-brand"><Swords className="size-5" aria-hidden />{t("koliStart")}</button>
        </div>
      )}
    </div>
  );
}
