"use client";

import { useId, useState } from "react";
import { Coins, Flag, Flame, Hammer, Map as MapIcon, PlayCircle, Shield, Swords, TriangleAlert, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { flagSrc } from "@/games/aoe4/components/civ-flag";
import type { TipView } from "@/games/aoe4/tips";

export type TipMode = "age" | "unit" | "vs" | "theme";

export type TipLabels = {
  modes: Record<TipMode, string>;
  ages: Record<string, string>;
  anyAge: string;
  units: Record<string, string>;
  unitIcons: Record<string, string>;
  otherUnits: string;
  themes: Record<string, string>;
  otherThemes: string;
  /** "Contre Anglais" per civilization. */
  civs: Record<string, string>;
  /** Plain civilization names. */
  civNames: Record<string, string>;
  anyCiv: string;
  /** "Voir les {n} autres" with {n} replaced. */
  more: string;
  less: string;
  readMore: string;
  video: string;
  groupedBy: string;
  all: string;
};

/** One icon and one colour per theme, so a list reads at a glance. */
const THEME_LOOK: Record<string, { icon: LucideIcon; bar: string; text: string }> = {
  economy: { icon: Coins, bar: "bg-mustard", text: "text-mustard-text" },
  build: { icon: Hammer, bar: "bg-brand", text: "text-brand-text" },
  army: { icon: Swords, bar: "bg-danger", text: "text-danger" },
  pressure: { icon: Flame, bar: "bg-pink", text: "text-pink-text" },
  defense: { icon: Shield, bar: "bg-teal", text: "text-teal-text" },
  map: { icon: MapIcon, bar: "bg-info", text: "text-info-text" },
  siege: { icon: Flag, bar: "bg-muted-foreground", text: "text-muted-foreground" },
  mistake: { icon: TriangleAlert, bar: "bg-mustard", text: "text-mustard-text" },
};
const ROMAN = ["", "I", "II", "III", "IV"];
const LONG = 260;

function TipItem({ tip, labels, folded = false }: { tip: TipView; labels: TipLabels; folded?: boolean }) {
  const [open, setOpen] = useState(false);
  const look = THEME_LOOK[tip.themes[0]] ?? THEME_LOOK.build;
  // "folded": the lot C card, one line of the text until a tap (the whole text is in the page).
  const long = tip.body.length > (folded ? 90 : LONG);
  const body = tip.body.replace(/\s→\s/g, "\n→ ");
  return (
    <li className="relative overflow-hidden rounded-xl border border-border bg-card/60 py-3 pr-2 pl-4">
      <span aria-hidden className={cn("absolute inset-y-0 left-0 w-1", look.bar)} />
      <div className="flex gap-2">
        <div className="min-w-0 flex-1 space-y-1.5">
          <p className="font-medium leading-snug">{tip.title}</p>
          <p className={cn("flex flex-wrap items-center gap-x-2.5 gap-y-1", folded && !open && "max-sm:hidden")}>
            {tip.ages.map((a) => (
              <span key={a} title={labels.ages[a]} className="rounded-md border border-border px-1.5 font-pixel text-xs leading-5 text-muted-foreground">
                {ROMAN[a]}
                <span className="sr-only"> {labels.ages[a]}</span>
              </span>
            ))}
            {tip.themes.map((th) => {
              const l = THEME_LOOK[th];
              if (!l) return null;
              const Icon = l.icon;
              return (
                <span key={th} className={cn("inline-flex items-center gap-1 text-xs", l.text)}>
                  <Icon className="size-3.5" aria-hidden />
                  {labels.themes[th]}
                </span>
              );
            })}
            {tip.units.slice(0, 4).map((u) => (
              // eslint-disable-next-line @next/next/no-img-element -- small unit icon from data.aoe4world
              <img key={u} src={labels.unitIcons[u]} alt={labels.units[u]} title={labels.units[u]} width={24} height={24} loading="lazy" className="size-6 rounded bg-muted" />
            ))}
          </p>
          {body && <p className={cn("text-sm leading-relaxed whitespace-pre-line text-muted-foreground", long && !open && (folded ? "line-clamp-1" : "line-clamp-3"))}>{body}</p>}
          {long && (
            <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="min-h-8 text-xs font-medium text-brand-text hover:underline">
              {open ? labels.less : labels.readMore}
            </button>
          )}
        </div>
        <a href={tip.link} target="_blank" rel="noopener noreferrer" aria-label={labels.video} title={labels.video} className="grid size-11 shrink-0 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground">
          <PlayCircle className="size-5" aria-hidden />
        </a>
      </div>
    </li>
  );
}

/** A list of tips: the first four, the rest one tap away on the same page. */
export function TipList({ tips, labels, shown = 4, folded = false }: { tips: TipView[]; labels: TipLabels; shown?: number; folded?: boolean }) {
  const hidden = tips.length - shown;
  return (
    <div className="space-y-2">
      <ul className="space-y-2">
        {tips.slice(0, shown).map((t) => (
          <TipItem key={t.id} tip={t} labels={labels} folded={folded} />
        ))}
      </ul>
      {/* The rest is in the page too (details/summary): nothing is loaded on click, nothing is lost for search engines. */}
      {hidden > 0 && (
        <details data-more className="group">
          <summary className="inline-flex min-h-11 cursor-pointer items-center text-sm font-medium text-brand-text hover:underline">
            <span className="group-open:hidden">{labels.more.replace("{n}", String(hidden))}</span>
            <span className="hidden group-open:inline">{labels.less}</span>
          </summary>
          <ul className="mt-2 space-y-2">
            {tips.slice(shown).map((t) => (
              <TipItem key={t.id} tip={t} labels={labels} folded={folded} />
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}

type Group = { key: string; label: string; icon?: string; tips: TipView[] };

function groupsFor(tips: TipView[], mode: TipMode, labels: TipLabels): Group[] {
  const by = new Map<string, TipView[]>();
  const add = (k: string, t: TipView) => by.set(k, [...(by.get(k) ?? []), t]);
  for (const t of tips) {
    const keys = mode === "age" ? t.ages.map(String) : mode === "unit" ? t.units : mode === "vs" ? t.vs : t.themes;
    if (keys.length) for (const k of keys) add(k, t);
    else add("", t);
  }
  const rest = by.get("");
  by.delete("");
  const entries = [...by.entries()];
  // Ages in their order; units, opponents and themes by number of tips.
  if (mode === "age") entries.sort((a, b) => Number(a[0]) - Number(b[0]));
  else entries.sort((a, b) => b[1].length - a[1].length);
  const label = (k: string) => (mode === "age" ? labels.ages[k] : mode === "unit" ? labels.units[k] : mode === "vs" ? labels.civs[k] : labels.themes[k]) ?? k;
  const icon = (k: string) => (mode === "unit" ? labels.unitIcons[k] : mode === "vs" ? flagSrc(k) : undefined);
  const groups: Group[] = entries.map(([k, list]) => ({ key: k, label: label(k), icon: icon(k), tips: list }));
  if (rest?.length) groups.push({ key: "rest", label: mode === "age" ? labels.anyAge : mode === "unit" ? labels.otherUnits : mode === "vs" ? labels.anyCiv : labels.otherThemes, tips: rest });
  return groups;
}

function GroupHeading({ group, mode }: { group: Group; mode: TipMode }) {
  const look = mode === "theme" ? THEME_LOOK[group.key] : undefined;
  const Icon = look?.icon;
  return (
    <h3 className="flex items-center gap-2 text-base">
      {mode === "age" && group.key !== "rest" && (
        <span aria-hidden className="grid size-7 place-items-center rounded-md bg-brand/15 font-pixel text-xs text-brand-text">
          {ROMAN[Number(group.key)]}
        </span>
      )}
      {Icon && look && <Icon className={cn("size-5", look.text)} aria-hidden />}
      {group.icon && (
        // eslint-disable-next-line @next/next/no-img-element -- unit icon or flag
        <img src={group.icon} alt="" width={28} height={28} loading="lazy" className={mode === "vs" ? "h-4 w-auto rounded-[2px]" : "size-7 rounded bg-muted"} />
      )}
      {group.label}
      <span className="text-sm font-normal text-muted-foreground tabular-nums">({group.tips.length})</span>
    </h3>
  );
}

/**
 * Tips grouped the way the visitor picks: by age, by unit, by opponent or by theme. Tabs switch
 * the grouping in place; each group shows four tips and opens the rest on the same page.
 */
/**
 * `lazy`: the page sent only a first batch of `tips`; the rest (`total` in all) is fetched from `url` the first time the
 * visitor asks for it (the button, or another grouping), which keeps the page light.
 */
export function TipsBrowser({ tips: first, modes, labels, lazy }: { tips: TipView[]; modes: TipMode[]; labels: TipLabels; lazy?: { url: string; total: number } }) {
  const [mode, setModeState] = useState<TipMode>(modes[0]);
  const [all, setAll] = useState<TipView[] | null>(null);
  const [loading, setLoading] = useState(false);
  const id = useId();
  const tips = all ?? first;
  const loadAll = () => {
    if (!lazy || all || loading) return;
    setLoading(true);
    fetch(lazy.url)
      .then((r) => (r.ok ? (r.json() as Promise<TipView[]>) : Promise.reject(new Error(String(r.status)))))
      .then(setAll)
      .catch(() => {})
      .finally(() => setLoading(false));
  };
  const setMode = (m: TipMode) => {
    setModeState(m);
    loadAll();
  };
  const groups = groupsFor(tips, mode, labels);
  return (
    <div className="space-y-5">
      {modes.length > 1 && (
        <div className="flex items-center gap-2">
          <span aria-hidden className="shrink-0 text-sm text-muted-foreground max-sm:hidden">
            {labels.groupedBy}
          </span>
          <div role="tablist" aria-label={labels.groupedBy} className="flex gap-1.5 overflow-x-auto [scrollbar-width:none]">
            {modes.map((m) => (
              <button
                key={m}
                type="button"
                role="tab"
                id={`${id}-${m}`}
                aria-selected={mode === m}
                aria-controls={`${id}-panel`}
                onClick={() => setMode(m)}
                className={cn(
                  "min-h-11 shrink-0 rounded-lg border px-3 text-sm",
                  mode === m ? "border-brand bg-brand/15 font-medium text-foreground" : "border-border text-muted-foreground hover:border-brand/60 hover:text-foreground",
                )}
              >
                {labels.modes[m]}
              </button>
            ))}
          </div>
        </div>
      )}
      <div role="tabpanel" id={`${id}-panel`} aria-labelledby={`${id}-${mode}`} className="space-y-8">
        {groups.map((g) => (
          <section key={`${mode}-${g.key}`} id={mode === "theme" && g.key !== "rest" ? `theme-${g.key}` : undefined} className="scroll-mt-[calc(var(--page-bar-top)+4rem)] space-y-2">
            <GroupHeading group={g} mode={mode} />
            <TipList tips={g.tips} labels={labels} />
          </section>
        ))}
      </div>
      {lazy && !all && lazy.total > tips.length && (
        <button type="button" onClick={loadAll} disabled={loading} className="min-h-11 text-sm font-medium text-brand-text hover:underline">
          {labels.more.replace("{n}", String(lazy.total - tips.length))}
        </button>
      )}
    </div>
  );
}

export type FlagOption = { civ: string; count: number };

/** A row of flags to pick a civilization: only those with something to show, the busiest first. */
export function FlagPicker({ options, value, onChange, label, names, allLabel }: { options: FlagOption[]; value: string | null; onChange: (civ: string | null) => void; label: string; names: Record<string, string>; allLabel?: string }) {
  const chip = (active: boolean) =>
    cn("flex min-h-11 shrink-0 items-center gap-2 rounded-lg border px-2.5 text-sm", active ? "border-brand bg-brand/15 font-medium text-foreground" : "border-border text-muted-foreground hover:border-brand/60 hover:text-foreground");
  return (
    <div role="radiogroup" aria-label={label} className="flex gap-1.5 [scrollbar-width:none] max-sm:-mx-4 max-sm:overflow-x-auto max-sm:px-4 sm:flex-wrap">
      {allLabel && (
        <button type="button" role="radio" aria-checked={value === null} onClick={() => onChange(null)} className={chip(value === null)}>
          {allLabel}
        </button>
      )}
      {options.map((o) => (
        <button key={o.civ} type="button" role="radio" aria-checked={value === o.civ} onClick={() => onChange(o.civ)} className={chip(value === o.civ)} title={names[o.civ]}>
          {/* eslint-disable-next-line @next/next/no-img-element -- tiny static flag */}
          <img src={flagSrc(o.civ)} alt="" width={104} height={56} className="h-4 w-auto rounded-[2px]" />
          <span className="whitespace-nowrap">{names[o.civ]}</span>
          <span className="text-xs text-muted-foreground tabular-nums">{o.count}</span>
        </button>
      ))}
    </div>
  );
}

/** `count` and `lazy`: the page sent the tips of the first opponent only; the others come from `source` when picked. */
export type MatchupTips = { civ: string; withMe: TipView[]; general: TipView[]; winRate?: string; count?: number; lazy?: boolean };

/**
 * "{civ} contre chaque civilisation" (Martin, 16/12): pick an opponent by its flag, only among the
 * civilizations with tips, then read this matchup's tips and those that beat it whatever you play.
 */
export function CivMatchups({ matchups, labels, text, source }: { matchups: MatchupTips[]; labels: TipLabels; text: { pick: string; withMe: string; general: string; winRate: string }; source?: { civ: string; lang: string } }) {
  const [civ, setCiv] = useState<string | undefined>(matchups[0]?.civ);
  const [loaded, setLoaded] = useState<Record<string, { withMe: TipView[]; general: TipView[] }>>({});
  const pick = (c: string) => {
    setCiv(c);
    const base = matchups.find((x) => x.civ === c);
    if (!source || !base?.lazy || loaded[c]) return;
    fetch(`/api/aoe4/civ-tips?${new URLSearchParams({ civ: source.civ, lang: source.lang, part: "vs", vs: c })}`)
      .then((r) => (r.ok ? (r.json() as Promise<{ withMe: TipView[]; general: TipView[] }>) : Promise.reject(new Error(String(r.status)))))
      .then((d) => setLoaded((l) => ({ ...l, [c]: d })))
      .catch(() => {});
  };
  const base = matchups.find((x) => x.civ === civ) ?? matchups[0];
  const m = base && base.lazy ? { ...base, ...(loaded[base.civ] ?? { withMe: [], general: [] }) } : base;
  if (!m) return null;
  const name = labels.civNames[m.civ];
  return (
    <div className="space-y-5">
      <FlagPicker options={matchups.map((x) => ({ civ: x.civ, count: x.count ?? x.withMe.length + x.general.length }))} value={m.civ} onChange={(c) => c && pick(c)} label={text.pick} names={labels.civNames} />
      <div className="space-y-5 sm:rounded-xl sm:border sm:border-border sm:p-4">
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
          {/* eslint-disable-next-line @next/next/no-img-element -- flag */}
          <img src={flagSrc(m.civ)} alt="" width={104} height={56} className="h-6 w-auto rounded-[3px]" />
          <span className="text-lg font-semibold">{labels.civs[m.civ]}</span>
          {m.winRate && <span className="text-sm text-muted-foreground tabular-nums">{text.winRate.replace("{rate}", m.winRate)}</span>}
        </p>
        {m.withMe.length > 0 && (
          <div className="space-y-2">
            <h3 className="text-base">{text.withMe}</h3>
            <TipList key={`me-${m.civ}`} tips={m.withMe} labels={labels} />
          </div>
        )}
        {m.general.length > 0 && (
          <div className="space-y-2">
            <h3 className="text-base">{text.general.replace("{civ}", name)}</h3>
            <TipList key={`all-${m.civ}`} tips={m.general} labels={labels} shown={m.withMe.length ? 3 : 4} />
          </div>
        )}
      </div>
    </div>
  );
}

/** "Jouer contre {civ}": the tips to beat it, filtered by the civilization you play. */
export function CounterTips({ tips, labels, pickLabel, options: given, lazy }: { tips: (TipView & { by: string[] })[]; labels: TipLabels; pickLabel: string; options?: { civ: string; count: number }[]; lazy?: { url: string; total: number } }) {
  const [civ, setCiv] = useState<string | null>(null);
  const [all, setAll] = useState<(TipView & { by: string[] })[] | null>(null);
  const loadAll = () => {
    if (!lazy || all) return;
    fetch(lazy.url)
      .then((r) => (r.ok ? (r.json() as Promise<(TipView & { by: string[] })[]>) : Promise.reject(new Error(String(r.status)))))
      .then(setAll)
      .catch(() => {});
  };
  const list = all ?? tips;
  const counts = new Map<string, number>();
  for (const t of list) for (const c of t.by) counts.set(c, (counts.get(c) ?? 0) + 1);
  const options = given ?? [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([c, n]) => ({ civ: c, count: n }));
  const shown = civ ? list.filter((t) => t.by.includes(civ)) : list;
  return (
    <div className="space-y-5">
      {options.length > 0 && (
        <FlagPicker
          options={options}
          value={civ}
          onChange={(c) => {
            setCiv(c);
            if (c) loadAll();
          }}
          label={pickLabel}
          names={labels.civNames}
          allLabel={labels.all}
        />
      )}
      <TipsBrowser key={civ ?? "all"} tips={shown} modes={["age", "theme", "unit"]} labels={labels} lazy={!civ && !all ? lazy : undefined} />
    </div>
  );
}
