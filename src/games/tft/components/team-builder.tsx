"use client";
/* eslint-disable @next/next/no-img-element -- Data Dragon icons */

import { Trash2, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useMemo, useState } from "react";
import { toast } from "@/components/common/toaster";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { autoPlace } from "../board";
import { useSavedTeams } from "../saved";
import { activeTraits, MAX_EMBLEMS, MAX_TEAM, suggestTeams, type BuilderChampion, type BuilderTrait } from "../team";

export function TeamBuilder({ champions, traits, initial, initialEmblems = [] }: { champions: BuilderChampion[]; traits: BuilderTrait[]; initial: string[]; initialEmblems?: string[] }) {
  const t = useTranslations("Tft");
  const [ids, setIds] = useState<string[]>(initial);
  const [emblems, setEmblems] = useState<string[]>(initialEmblems);
  const [cost, setCost] = useState<number | null>(null);
  const [q, setQ] = useState("");
  const [label, setLabel] = useState("");
  const saved = useSavedTeams();
  const suggestions = useMemo(() => suggestTeams(champions, traits, MAX_TEAM, 4), [champions, traits]);
  const team = useMemo(() => ids.map((id) => champions.find((c) => c.id === id)).filter((c): c is BuilderChampion => !!c), [ids, champions]);
  const active = useMemo(() => activeTraits(team, traits, emblems), [team, traits, emblems]);
  const tiered = useMemo(() => traits.filter((x) => x.tiers.length >= 2 && x.icon), [traits]);
  const costs = useMemo(() => [...new Set(champions.map((c) => c.cost))].sort((a, b) => a - b), [champions]);
  const shown = champions.filter((c) => (cost === null || c.cost === cost) && (!q.trim() || `${c.name} ${c.traits.join(" ")}`.toLowerCase().includes(q.trim().toLowerCase())));

  // The team lives in the link, so it can be shared.
  useEffect(() => {
    const url = new URL(window.location.href);
    if (ids.length) url.searchParams.set("e", ids.join(","));
    else url.searchParams.delete("e");
    if (emblems.length) url.searchParams.set("em", emblems.join(","));
    else url.searchParams.delete("em");
    window.history.replaceState(null, "", url);
  }, [ids, emblems]);

  const toggle = (id: string) => {
    if (!ids.includes(id) && ids.length >= MAX_TEAM) return toast(t("teamFull", { max: MAX_TEAM }));
    setIds((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]));
  };
  const loadUnits = (list: string[]) => setIds(list.filter((id) => champions.some((c) => c.id === id)).slice(0, MAX_TEAM));
  const total = team.reduce((n, c) => n + c.cost, 0);

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="space-y-6">
        <section className="space-y-3" aria-live="polite">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-muted-foreground">
              {t("teamSize", { n: team.length, max: MAX_TEAM })} · {t("teamCost", { n: total })}
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={team.length === 0}
                onClick={() => {
                  navigator.clipboard?.writeText(window.location.href).then(() => toast(t("teamShared")));
                }}
                className="h-9 rounded-md border border-border px-3 text-sm hover:bg-muted disabled:opacity-40"
              >
                {t("teamShare")}
              </button>
              <button type="button" disabled={team.length === 0} onClick={() => setIds([])} className="flex h-9 items-center gap-1.5 rounded-md border border-border px-3 text-sm hover:bg-muted disabled:opacity-40">
                <Trash2 className="size-4" aria-hidden />
                {t("teamClear")}
              </button>
            </div>
          </div>
          {team.length === 0 ? (
            <p className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">{t("teamEmpty")}</p>
          ) : (
            <ul className="grid grid-cols-5 gap-2 sm:grid-cols-10">
              {team.map((c) => (
                <li key={c.id} className="relative">
                  <Link href={`/tft/champions/${c.id}`} title={c.name} className="block rounded-xl border border-border bg-card p-1 transition-colors hover:border-brand/60">
                    <img src={c.icon} alt={c.name} width={64} height={64} className="aspect-square w-full rounded-lg" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => toggle(c.id)}
                    aria-label={t("teamRemove", { name: c.name })}
                    className="absolute -top-1.5 -right-1.5 flex size-6 items-center justify-center rounded-full border border-border bg-background text-muted-foreground hover:text-danger"
                  >
                    <X className="size-3.5" aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
          )}
          {team.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <input value={label} onChange={(e) => setLabel(e.target.value)} maxLength={40} aria-label={t("simSaveName")} placeholder={t("simSaveName")} className="h-10 min-w-0 flex-1 rounded-md border border-border bg-card px-3 text-base sm:max-w-xs sm:text-sm" />
              <button
                type="button"
                onClick={() => {
                  saved.save(label, autoPlace(team.map((c) => ({ id: c.id, range: c.stats?.range ?? 1 }))));
                  setLabel("");
                  toast(t("simSaved"));
                }}
                className="h-10 rounded-md border border-border px-4 text-sm hover:bg-muted"
              >
                {t("teamSave")}
              </button>
            </div>
          )}
          {team.length > 0 && (
            <Link href={`/tft/simulateur?a=${ids.join(",")}`} className="inline-flex h-10 items-center rounded-md bg-brand px-4 text-sm font-medium text-brand-foreground">
              {t("teamSimulate")}
            </Link>
          )}
        </section>

        <section className="space-y-2">
          <h2 className="text-xl font-bold tracking-tight">{t("emblems")}</h2>
          <p className="text-sm text-muted-foreground">{t("emblemsHint", { max: MAX_EMBLEMS })}</p>
          {emblems.length > 0 && (
            <ul className="flex flex-wrap gap-1.5">
              {emblems.map((id, k) => {
                const tr = traits.find((x) => x.id === id);
                return (
                  <li key={`${id}-${k}`}>
                    <button type="button" onClick={() => setEmblems((cur) => cur.filter((_, j) => j !== k))} aria-label={t("emblemRemove", { name: tr?.name ?? id })} className="flex items-center gap-1.5 rounded-full border border-info/50 bg-info/15 py-1 pr-2 pl-1.5 text-xs">
                      {tr?.icon && <img src={tr.icon} alt="" width={20} height={20} className="size-5" />}
                      {tr?.name}
                      <X className="size-3" aria-hidden />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
          <div className="flex gap-1 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible" role="group" aria-label={t("emblems")}>
            {tiered.map((tr) => (
              <button
                key={tr.id}
                type="button"
                title={tr.name}
                aria-label={t("emblemAdd", { name: tr.name })}
                onClick={() => (emblems.length >= MAX_EMBLEMS ? toast(t("emblemsFull", { max: MAX_EMBLEMS })) : setEmblems((cur) => [...cur, tr.id]))}
                className="shrink-0 rounded-md border border-transparent p-1.5 hover:border-brand/60"
              >
                <img src={tr.icon} alt="" width={28} height={28} loading="lazy" className="size-7" />
              </button>
            ))}
          </div>
        </section>

        <section className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              aria-label={t("searchLabel")}
              placeholder={t("searchPlaceholder")}
              className="h-10 min-w-0 flex-1 rounded-md border border-border bg-card px-3 text-base sm:max-w-xs sm:text-sm"
            />
            <div className="flex flex-wrap gap-1" role="group" aria-label={t("teamFilterCost")}>
              {[null, ...costs].map((c) => (
                <button
                  key={c ?? "all"}
                  type="button"
                  aria-pressed={cost === c}
                  onClick={() => setCost(c)}
                  className={cn("rounded-md border px-3 py-2 text-sm", cost === c ? "border-info/60 bg-info/15" : "border-transparent text-muted-foreground hover:text-foreground")}
                >
                  {c === null ? t("all") : c <= 5 ? t("cost", { n: c }) : t("special")}
                </button>
              ))}
            </div>
          </div>
          <ul className="grid grid-cols-4 gap-2 sm:grid-cols-6 lg:grid-cols-8">
            {shown.map((c) => {
              const on = ids.includes(c.id);
              return (
                <li key={c.id}>
                  <button
                    type="button"
                    aria-pressed={on}
                    aria-label={on ? t("teamRemove", { name: c.name }) : t("teamAdd", { name: c.name })}
                    onClick={() => toggle(c.id)}
                    className={cn("flex w-full flex-col items-center gap-1 rounded-xl border p-1.5 text-center transition-colors", on ? "border-info/70 bg-info/15" : "border-transparent hover:border-brand/60")}
                  >
                    <img src={c.icon} alt="" width={56} height={56} loading="lazy" className="aspect-square w-full max-w-14 rounded-lg" />
                    <span className="w-full truncate text-xs opacity-70">{c.name}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      </div>

      <aside className="space-y-2">
        <h2 className="text-xl font-bold tracking-tight">{t("teamTraits")}</h2>
        {active.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("teamNoTrait")}</p>
        ) : (
          <ul className="space-y-1.5">
            {active.map((a) => (
              <li key={a.trait.name}>
                <Link
                  href={a.trait.id && a.trait.icon ? `/tft/traits/${a.trait.id}` : "/tft/traits"}
                  className={cn("flex items-center gap-3 rounded-xl border bg-card p-2 transition-colors hover:border-brand/60", a.tier > 0 ? "border-info/50" : "border-border opacity-70")}
                >
                  {a.trait.icon && <img src={a.trait.icon} alt="" width={32} height={32} className="size-8 shrink-0" />}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">{a.trait.name}</span>
                    <span className="block text-xs text-muted-foreground">
                      {a.trait.tiers.length === 0 ? t("traitCount", { count: a.count }) : a.tier > 0 ? t("traitActive", { count: a.count, tier: a.tier }) : t("traitProgress", { count: a.count, next: a.next ?? a.count })}
                    </span>
                  </span>
                  {a.trait.tiers.length > 0 && (
                    <span className="flex shrink-0 gap-1 font-mono text-xs">
                      {a.trait.tiers.map((n) => (
                        <span key={n} className={cn("rounded px-1.5 py-0.5", n === a.tier ? "bg-info/20 text-info-text" : "text-muted-foreground")}>
                          {n}
                        </span>
                      ))}
                    </span>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        )}
        <section className="space-y-2 pt-4">
          <h2 className="text-xl font-bold tracking-tight">{t("simMyTeams")}</h2>
          {saved.synced && <p className="text-xs text-teal-text">{t("simSyncOn")}</p>}
          {saved.teams.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t("simNoTeams")}</p>
          ) : (
            <ul className="space-y-2">
              {saved.teams.map((tm) => (
                <li key={tm.id} className="space-y-1 rounded-lg border border-border bg-card p-2">
                  <div className="flex items-center gap-2">
                    <p className="min-w-0 flex-1 truncate text-sm font-medium">{tm.name}</p>
                    <button type="button" onClick={() => { saved.remove(tm.id); toast(t("simDeleted")); }} aria-label={t("simDelete", { name: tm.name })} className="rounded-md p-1.5 text-muted-foreground hover:text-danger">
                      <Trash2 className="size-4" aria-hidden />
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-0.5">
                    {tm.units.map((u, k) => (champions.find((c) => c.id === u.champ) ? <img key={k} src={champions.find((c) => c.id === u.champ)!.icon} alt="" className="size-6 rounded" /> : null))}
                  </div>
                  <button type="button" onClick={() => loadUnits(tm.units.map((u) => u.champ))} className="rounded-md border border-border px-2 py-1 text-xs hover:bg-muted">
                    {t("teamLoad")}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
        {suggestions.length > 0 && (
          <section className="space-y-2 pt-4">
            <h2 className="text-xl font-bold tracking-tight">{t("simSuggest")}</h2>
            <p className="text-xs text-muted-foreground">{t("simSuggestHint")}</p>
            <ul className="space-y-2">
              {suggestions.map((s) => (
                <li key={s.name} className="space-y-1 rounded-lg border border-border bg-card p-2">
                  <p className="text-sm font-medium">{t("simSuggestName", { name: s.name })}</p>
                  <div className="flex flex-wrap gap-0.5">
                    {s.ids.map((id) => <img key={id} src={champions.find((c) => c.id === id)?.icon} alt="" className="size-6 rounded" />)}
                  </div>
                  <button type="button" onClick={() => loadUnits(s.ids)} className="rounded-md border border-border px-2 py-1 text-xs hover:bg-muted">
                    {t("teamLoad")}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}
      </aside>
    </div>
  );
}
