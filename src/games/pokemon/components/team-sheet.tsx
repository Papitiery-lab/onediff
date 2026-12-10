"use client";

import { useLocale, useTranslations } from "next-intl";
import type { Lang } from "@/i18n/format";
import { cn } from "@/lib/utils";
import { ABILITIES, abilityName, descText, itemName, MOVES, moveName, natureMod, natureName, speciesById, speciesName, statValue, STATS, type Stat } from "../dex";
import type { SetData } from "../showdown";
import { ItemIcon, MonSprite, TypeBadgeView } from "./marks";

/** Live state of a Pokémon in battle, laid over its sheet: HP left and K.O. */
export type SheetLive = { hp: number; maxhp: number; fainted: boolean };

/**
 * Everything about a team on one screen: for each Pokémon its types, item, ability (with what it does), nature,
 * the four attacks (type, power, accuracy, effect) and the six stats at level 50 with the stat points spent.
 * Shown when picking a team and during the battle, so the player knows what each Pokémon does.
 */
export function TeamSheet({ sets, live, className }: { sets: SetData[]; live?: (s: SetData, i: number) => SheetLive | undefined; className?: string }) {
  const lang = useLocale() as Lang;
  return (
    <div className={cn("grid gap-3 md:grid-cols-2", className)}>
      {sets.map((s, i) => <MonSheet key={`${s.species}-${i}`} set={s} lang={lang} live={live?.(s, i)} />)}
    </div>
  );
}

const STAT_SHORT: Record<Stat, { fr: string; en: string }> = {
  hp: { fr: "PV", en: "HP" }, atk: { fr: "Atq", en: "Atk" }, def: { fr: "Déf", en: "Def" }, spa: { fr: "A.Spé", en: "SpA" }, spd: { fr: "D.Spé", en: "SpD" }, spe: { fr: "Vit", en: "Spe" },
};

function MonSheet({ set, lang, live }: { set: SetData; lang: Lang; live?: SheetLive }) {
  const t = useTranslations("PokemonArena");
  const sp = speciesById(set.species);
  if (!sp) return null;
  const ability = ABILITIES[set.ability];
  const values = STATS.map((k, i) => ({ k, base: sp.stats[i], v: statValue(k, sp.stats[i], set.points[k], natureMod(set.nature, k)), pts: set.points[k], mod: natureMod(set.nature, k) }));
  const max = Math.max(...values.map((x) => x.v));
  return (
    <article className={cn("space-y-2 rounded-xl border border-border bg-card p-3", live?.fainted && "opacity-50 grayscale")}>
      <header className="flex items-center gap-3">
        <MonSprite species={sp} size={56} />
        <div className="min-w-0 flex-1 space-y-1">
          <p className="flex flex-wrap items-center gap-2">
            <span className="truncate font-bold">{speciesName(sp, lang)}</span>
            {sp.types.map((x) => <TypeBadgeView key={x} type={x} lang={lang} className="px-1.5 text-xs" />)}
          </p>
          {live && <p className="font-mono text-xs text-muted-foreground tabular-nums">{live.fainted ? t("sheet.ko") : `${t("sheet.hp")} ${live.hp} / ${live.maxhp}`}</p>}
          <p className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs">
            {set.item && <span className="inline-flex items-center gap-1"><ItemIcon name={itemName(set.item, "en")} size={18} />{itemName(set.item, lang)}</span>}
            {set.nature && <span className="text-muted-foreground">{t("sheet.nature")} <b className="text-foreground">{natureName(set.nature, lang)}</b></span>}
          </p>
        </div>
      </header>
      {set.ability && (
        <p className="text-xs">
          <span className="font-semibold">{abilityName(set.ability, lang)}</span>
          {ability && <span className="text-muted-foreground"> · {descText(ability, lang)}</span>}
        </p>
      )}
      <ul className="space-y-1">
        {set.moves.filter(Boolean).map((id) => {
          const mv = MOVES[id];
          return (
            <li key={id} className="rounded-lg bg-muted/40 px-2 py-1.5 text-xs">
              <span className="flex flex-wrap items-center gap-2">
                {mv && <TypeBadgeView type={mv.type} lang={lang} className="px-1.5 text-xs" />}
                <span className="font-semibold">{moveName(id, lang)}</span>
                {mv && (
                  <span className="ml-auto font-mono text-xs text-muted-foreground tabular-nums">
                    {t(`cat.${mv.cat}`)} · {t("tipPower")} {mv.bp || "–"} · {t("tipAcc")} {mv.acc ? `${mv.acc} %` : "–"}
                    {mv.prio !== 0 && ` · ${t("tipPrio")} ${mv.prio > 0 ? `+${mv.prio}` : mv.prio}`}
                  </span>
                )}
              </span>
              {mv && descText(mv, lang) && <span className="mt-0.5 block leading-snug text-muted-foreground">{descText(mv, lang)}</span>}
            </li>
          );
        })}
        {!set.moves.some(Boolean) && <li className="text-xs text-muted-foreground">{t("sheet.noMoves")}</li>}
      </ul>
      <div className="grid grid-cols-6 gap-1 text-center" aria-label={t("sheet.stats")}>
        {values.map((x) => (
          <div key={x.k} title={`${t("sheet.base")} ${x.base}${x.pts ? ` · +${x.pts} ${t("sheet.points")}` : ""}`} className="space-y-0.5">
            <span className={cn("block text-xs font-semibold uppercase", x.mod > 0 ? "text-success" : x.mod < 0 ? "text-danger" : "text-muted-foreground")}>
              {STAT_SHORT[x.k][lang]}{x.mod > 0 ? "+" : x.mod < 0 ? "−" : ""}
            </span>
            <span className="block font-mono text-sm font-bold tabular-nums">{x.v}</span>
            <span className="block h-1 overflow-hidden rounded-full bg-muted" aria-hidden>
              <span className="block h-full bg-brand" style={{ width: `${(x.v / max) * 100}%` }} />
            </span>
            {x.pts > 0 && <span className="block font-mono text-xs text-brand-text">+{x.pts}</span>}
          </div>
        ))}
      </div>
    </article>
  );
}
