"use client";

import { Check, Shuffle, Trash2, X } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { LocalCombobox, type ComboOption } from "@/components/common/local-combobox";
import type { Lang } from "@/i18n/format";
import { cn } from "@/lib/utils";
import { speciesById, speciesName, toId } from "../dex";
import type { SetData } from "../showdown";
import { ARCHETYPES, archetypeOf, keyMon, type Archetype } from "../arena/teams";
import { Link } from "@/i18n/navigation";
import { MonSprite } from "./marks";

/** A team the player can pick (theirs, the builder's, or a proven one) or face. `label` = its own name, if any. */
export type ArenaTeam = { id: string; label: string; detail?: string; /** Page of the team sheet, for reference teams. */ href?: string; /** ISO day of the tournament. */ date?: string; sets: SetData[] };
export type NamedTeam = ArenaTeam & { arch: Archetype; title: string; mine: boolean };

/** "Pluie · Archaludon": the plan, then the Pokémon the team is built around. Own teams keep their name. */
export function useNamedTeams(teams: ArenaTeam[], mine: (t: ArenaTeam) => boolean): NamedTeam[] {
  const t = useTranslations("PokemonArena");
  const lang = useLocale() as Lang;
  return useMemo(() => {
    const seen = new Map<string, number>();
    return teams.map((tm) => {
      const arch = archetypeOf(tm.sets);
      const key = speciesById(keyMon(tm.sets));
      let title = tm.label || `${t(`arch.${arch}`)} · ${key ? speciesName(key, lang) : ""}`;
      const n = (seen.get(title) ?? 0) + 1;
      seen.set(title, n);
      if (n > 1 && !tm.label) title = `${title} (${n})`;
      return { ...tm, arch, title, mine: mine(tm) };
    });
  }, [teams, mine, t, lang]);
}

const PAGE = 6;

/** "Méga-Dracaufeu Y" counts as Dracaufeu: building around a Pokémon includes its Méga. */
const baseOf = (id: string) => {
  const sp = speciesById(id);
  return sp ? toId(sp.base) : id;
};

/**
 * Teams as cards (name, six Pokémon, where it comes from), filtered by plan: rain, sun, Trick Room… Six are shown,
 * the rest on demand, so the choice stays simple even with forty reference teams.
 */
export function TeamPicker({ teams, value, onChange, random, onRemove }: { teams: NamedTeam[]; value: string; onChange: (id: string) => void; random?: boolean; onRemove?: (id: string) => void }) {
  const t = useTranslations("PokemonArena");
  const lang = useLocale() as Lang;
  const [arch, setArch] = useState<Archetype | "all" | "mine">("all");
  const [open, setOpen] = useState(false);
  const [asking, setAsking] = useState("");
  const [query, setQuery] = useState("");
  const present = ARCHETYPES.filter((a) => teams.some((x) => x.arch === a));
  const hasMine = teams.some((x) => x.mine);
  // The Pokémon found in these teams (by base species), most played first, for the "with this Pokémon" filter.
  const mons = useMemo(() => {
    const n = new Map<string, number>();
    for (const tm of teams) for (const b of new Set(tm.sets.map((s) => baseOf(s.species)))) n.set(b, (n.get(b) ?? 0) + 1);
    return [...n].sort((a, b) => b[1] - a[1]).map(([id]) => speciesById(id)).filter((x) => !!x);
  }, [teams]);
  const q = query.trim().toLowerCase();
  const mon = q ? mons.find((s) => speciesName(s, lang).toLowerCase() === q || s.name.toLowerCase() === q) ?? mons.find((s) => speciesName(s, lang).toLowerCase().startsWith(q)) : undefined;
  const monOptions = useMemo<ComboOption[]>(() => mons.map((s) => ({ value: s.id, label: speciesName(s, lang), aliases: [s.name, s.fr] })), [mons, lang]);
  const list = teams.filter((x) => (arch === "all" ? true : arch === "mine" ? x.mine : x.arch === arch) && (!q || (!!mon && x.sets.some((s) => baseOf(s.species) === mon.id))));
  // The picked team stays visible even when it is past the first six.
  const shown = open ? list : [...list.slice(0, PAGE), ...list.slice(PAGE).filter((x) => x.id === value)];
  const chip = (on: boolean) => cn("inline-flex min-h-10 items-center rounded-full border px-3 text-xs font-semibold transition-colors", on ? "border-brand bg-brand text-on-brand" : "border-border text-muted-foreground hover:text-foreground");

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-1.5" role="group" aria-label={t("filterPlan")}>
        <button type="button" aria-pressed={arch === "all"} onClick={() => setArch("all")} className={chip(arch === "all")}>{t("allTeams")}</button>
        {hasMine && <button type="button" aria-pressed={arch === "mine"} onClick={() => setArch("mine")} className={chip(arch === "mine")}>{t("mineOnly")}</button>}
        {present.map((a) => (
          <button key={a} type="button" aria-pressed={arch === a} onClick={() => setArch(a)} className={chip(arch === a)}>{t(`arch.${a}`)}</button>
        ))}
      </div>
      {mons.length > 1 && (
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex items-center">
            <LocalCombobox
              options={monOptions}
              label={t("withMon")}
              placeholder={t("withMon")}
              query={query}
              onQuery={setQuery}
              onPick={(o) => setQuery(o.label)}
              className="w-64"
              inputClassName="h-9 rounded-lg border border-border bg-background pr-8 pl-3 text-sm"
            />
            {query && (
              <button type="button" onClick={() => setQuery("")} aria-label={t("clearMon")} className="absolute top-1/2 right-1.5 grid size-6 -translate-y-1/2 place-items-center rounded text-muted-foreground hover:text-foreground">
                <X className="size-3.5" aria-hidden />
              </button>
            )}
          </div>
          {!q && mons.slice(0, 8).map((s) => (
            <button key={s.id} type="button" title={speciesName(s, lang)} aria-label={`${t("withMon")} : ${speciesName(s, lang)}`} onClick={() => setQuery(speciesName(s, lang))} className="rounded-lg p-0.5 hover:bg-muted">
              <MonSprite species={s} size={30} />
            </button>
          ))}
          {q && <span className="text-xs text-muted-foreground">{mon ? t("monTeams", { n: list.length, mon: speciesName(mon, lang) }) : t("noMon")}</span>}
        </div>
      )}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3">
        {random && (
          <button type="button" aria-pressed={value === "random"} onClick={() => onChange("random")} className={cn("flex items-center gap-3 rounded-xl border p-3 text-left transition-colors", value === "random" ? "border-brand bg-brand/10" : "border-border hover:border-brand/50")}>
            <Shuffle className="size-8 shrink-0 text-brand-text" aria-hidden />
            <span>
              <span className="block font-semibold">{t("randomTeam")}</span>
              <span className="block text-xs text-muted-foreground">{t("randomHint")}</span>
            </span>
          </button>
        )}
        {shown.map((tm) => {
          const on = tm.id === value;
          const removable = !!onRemove && tm.mine;
          return (
            <div key={tm.id} className={cn("relative min-w-0 rounded-xl border transition-colors", on ? "border-brand bg-brand/10" : "border-border hover:border-brand/50")}>
              <button type="button" aria-pressed={on} onClick={() => onChange(tm.id)} className="block w-full space-y-1.5 rounded-xl p-3 text-left">
                {on && <Check className="absolute top-2 right-2 size-4 text-brand-text" aria-hidden />}
                <span className={cn("block truncate font-semibold", removable ? "pr-12" : "pr-5")}>{tm.title}</span>
                <span className="grid w-fit grid-cols-3 gap-0.5">
                  {tm.sets.map((s, i) => {
                    const sp = speciesById(s.species);
                    return sp ? <span key={i} title={speciesName(sp, lang)} className="flex size-10 items-center justify-center"><MonSprite species={sp} size={36} /></span> : null;
                  })}
                </span>
                <span className="block truncate text-xs text-muted-foreground">{tm.mine ? (tm.label ? t(`arch.${tm.arch}`) : t("mineOnly")) : [tm.date, tm.detail || t("referenceTeam")].filter(Boolean).join(" · ")}</span>
                {tm.href && <span className="block h-5" aria-hidden />}
              </button>
              {tm.href && (
                <Link href={tm.href} className="absolute right-3 bottom-2 text-xs font-semibold text-brand-text hover:underline">{t("teamPage")}</Link>
              )}
              {removable && asking !== tm.id && (
                <button type="button" onClick={() => setAsking(tm.id)} title={t("deleteTeam")} aria-label={`${t("deleteTeam")} : ${tm.title}`} className="absolute top-1.5 right-7 grid size-7 place-items-center rounded-md text-muted-foreground hover:bg-danger/10 hover:text-danger">
                  <Trash2 className="size-4" aria-hidden />
                </button>
              )}
              {removable && asking === tm.id && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 rounded-xl bg-card/95 p-3 text-center text-sm">
                  <span>{t("deleteAsk", { team: tm.title })}</span>
                  <span className="flex gap-2">
                    <button type="button" onClick={() => { setAsking(""); onRemove!(tm.id); }} className="rounded-lg bg-danger px-3 py-1 text-xs font-semibold text-white hover:opacity-90">{t("deleteYes")}</button>
                    <button type="button" onClick={() => setAsking("")} className="rounded-lg border border-border px-3 py-1 text-xs font-semibold hover:bg-muted">{t("forfeitNo")}</button>
                  </span>
                </div>
              )}
            </div>
          );
        })}
      </div>
      {list.length > PAGE && (
        <button type="button" onClick={() => setOpen(!open)} className="text-sm font-medium text-brand-text hover:underline">
          {open ? t("showLess") : t("showMore", { n: list.length - PAGE })}
        </button>
      )}
    </div>
  );
}
