"use client";

import type { CSSProperties, ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Lock, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { SectionTitle } from "@/components/common/section-title";
import { itemName, type Catalog } from "../catalog-lite";
import passives from "../data/passives.json";
import { inFight } from "../forge";
import { figureUrl, lookOf, officialArt } from "../look";
import { PERCENT_KEYS, RES_CAP, SLOT_IDS, STAT_GROUPS, canExo, itemIcon, type Build, type Computed, type SlotId } from "../model";
import { survivability } from "../solver";
import { ClassFigure } from "./class-figure";
import { StatIcon } from "./stat-icon";

type Lang = "fr" | "en";
type Passive = [nameFr: string, nameEn: string, fr: string[], en: string[]];
const PASSIVES = passives as unknown as Record<string, Passive>;

const LEFT: SlotId[] = ["hat", "amulet", "cloak", "belt", "boots"];
const RELICS: SlotId[] = ["d1", "d2", "d3", "d4", "d5", "d6"];
const bigIcon = (ic: number) => itemIcon(ic).replace("-64.png", "-128.png");

/** The stage: the character wearing the build, its places on both sides, the Dofus and trophies under it. Any place opens the picker. */
export function CharacterStage({ build, cat, open, onOpen, sex, symbol, kept, runes, children }: { build: Build; cat: Catalog; open: SlotId | null; onOpen: (s: SlotId) => void; sex: "m" | "f"; symbol?: string; kept?: ReadonlySet<SlotId>; runes?: Partial<Record<SlotId, string>>; children?: ReactNode }) {
  const t = useTranslations("Dofus");
  const lang = useLocale() as Lang;
  const itemOf = (s: SlotId) => (build.slots[s] == null ? undefined : cat.itemById.get(build.slots[s] as number));
  // A pet and a mount share one place in the game: one tile for both.
  const beast: SlotId = build.slots.mount != null ? "mount" : "pet";
  const right: SlotId[] = ["weapon", "shield", "ring1", "ring2", beast];
  const icons = Object.fromEntries(SLOT_IDS.flatMap((s) => { const it = itemOf(s); return it ? [[s, bigIcon(it.ic)]] : []; })) as Partial<Record<SlotId, string>>;
  const look = lookOf(build.cls, sex);
  const tile = (s: SlotId, relic = false) => {
    const it = itemOf(s);
    const name = s === beast ? t("petOrMount") : t(`slots.${s}` as "slots.amulet");
    const mage = build.exo?.[s];
    const exo = mage && canExo(it, mage) ? mage : null;
    const active = open === s || (s === beast && (open === "pet" || open === "mount"));
    return (
      <button
        key={s}
        type="button"
        onClick={() => onOpen(s)}
        aria-expanded={active}
        aria-label={`${name} : ${it ? itemName(it, lang) : t("empty")}${exo ? `, +1 ${t(`stat.${exo}` as "stat.ap")}` : ""}`}
        title={it ? itemName(it, lang) : name}
        className={cn(
          "group relative grid aspect-square w-full place-items-center border bg-background/75 transition-colors hover:border-info",
          relic ? "rounded-full" : "rounded-xl",
          active ? "border-info ring-2 ring-info/50" : kept?.has(s) ? "border-info" : "border-border",
          it && it.l > build.level && "border-danger",
        )}
      >
        {it ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={bigIcon(it.ic)} alt="" width={64} height={64} className="size-[84%] object-contain" />
        ) : (
          <>
            <Plus className="size-4 text-muted-foreground group-hover:text-foreground" aria-hidden />
            {!relic && <span className="absolute inset-x-0 bottom-0.5 truncate text-center text-xs leading-tight tracking-tighter text-muted-foreground">{s === beast ? t("slotPet") : name}</span>}
          </>
        )}
        {exo && <span className="absolute bottom-0 left-0 flex items-center gap-0.5 rounded-tr-lg rounded-bl-[11px] border-t border-r border-info bg-background px-1 text-xs leading-4 font-bold">+1<StatIcon k={exo} className="size-3" /></span>}
        {it && kept?.has(s) && <span className="absolute -top-1.5 -left-1.5 grid size-5 place-items-center rounded-full border-2 border-background bg-info-text text-background"><Lock className="size-2.5" strokeWidth={3} aria-hidden /></span>}
        {it && runes?.[s] && <span className="absolute -right-1 -bottom-1 size-4 rotate-45 rounded-[4px] border-2 border-background" style={{ background: runes[s] }} />}
        {it && PASSIVES[it.i] && <span className="absolute -top-1 -right-1 size-3 rounded-full border-2 border-background bg-mustard" title={PASSIVES[it.i][lang === "en" ? 1 : 0]} />}
      </button>
    );
  };
  return (
    <div
      style={{ "--c1": look[4], "--c2": look[2] } as CSSProperties}
      className="relative overflow-hidden rounded-2xl border border-border bg-[radial-gradient(75%_60%_at_50%_42%,color-mix(in_oklab,var(--c1)_34%,var(--card)),var(--card)_78%)] p-2.5 sm:p-4"
    >
      {symbol && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={symbol} alt="" aria-hidden className="pointer-events-none absolute top-1/2 left-1/2 w-[78%] max-w-md -translate-x-1/2 -translate-y-[62%] opacity-[.13]" />
      )}
      {children && <div className="relative mb-2">{children}</div>}
      <div className="relative mx-auto grid max-w-2xl grid-cols-[54px_minmax(0,1fr)_54px] items-center gap-1 sm:grid-cols-[72px_minmax(0,1fr)_72px]">
        <div className="grid gap-1.5">{LEFT.map((s) => tile(s))}</div>
        <ClassFigure cls={build.cls} sex={sex} icons={icons} label={t("sheetFigure")} className="mx-auto h-auto w-full max-w-[400px]" alive />
        <div className="grid gap-1.5">{right.map((s) => tile(s))}</div>
      </div>
      <div role="group" aria-label={t("relics")} className="relative mx-auto mt-2 grid max-w-md grid-cols-6 gap-1.5 sm:gap-2">
        {RELICS.map((s) => tile(s, true))}
      </div>
      {(officialArt(build.cls, sex) || figureUrl(build.cls, sex)) && <p className="relative mt-2 text-center text-xs text-muted-foreground">{t("artCredit")}</p>}
    </div>
  );
}

const ELEMENTS = [
  { id: "elNeutral", icon: "neutral", stat: "str", dmg: "dmgNeutral", res: "resNeutral", flat: "flatResNeutral", color: "#a7a196" },
  { id: "elEarth", icon: "str", stat: "str", dmg: "dmgEarth", res: "resEarth", flat: "flatResEarth", color: "#b3793f" },
  { id: "elFire", icon: "int", stat: "int", dmg: "dmgFire", res: "resFire", flat: "flatResFire", color: "#e2552c" },
  { id: "elWater", icon: "cha", stat: "cha", dmg: "dmgWater", res: "resWater", flat: "flatResWater", color: "#3b97d8" },
  { id: "elAir", icon: "agi", stat: "agi", dmg: "dmgAir", res: "resAir", flat: "flatResAir", color: "#55ab50" },
] as const;
const IN_TABLE = new Set<string>(ELEMENTS.flatMap((e) => [e.stat, e.dmg, e.res, e.flat]));
const TOP = ["ap", "mp", "range", "vit", "crit"] as const;
const REST = [...new Set(["power", "dmg", ...STAT_GROUPS.flatMap((g) => g.keys)])].filter((k) => !IN_TABLE.has(k) && !(TOP as readonly string[]).includes(k));

/** The numbers a player checks first, each with its name: two rows of three on a phone and in a narrow column, else one line. */
export function SheetTotals({ stats, gear }: { stats: Record<string, number>; gear: Computed["gear"] }) {
  const t = useTranslations("Dofus");
  const lang = useLocale();
  const cells = [...TOP.map((k) => ({ k: k as string, n: stats[k], name: k === "crit" ? t("critShort") : t(`stat.${k}` as "stat.ap") })), { k: "surv", n: survivability(stats), name: t("stat.surv") }];
  return (
    <dl className="grid grid-cols-3 gap-1.5 text-center sm:max-xl:grid-cols-6">
      {cells.map(({ k, n, name }) => {
        // "12 + 1, AP in a fight": the gear stops at 12, a worn Dofus adds the rest.
        const extra = inFight(stats, gear, k);
        return (
        <div key={k} data-motion="1" title={k === "surv" ? t("survHint") : undefined} className="flex flex-col-reverse rounded-xl border border-border bg-card py-2">
          <dt className={cn("px-1 text-[13px] text-muted-foreground", extra ? "leading-tight" : "truncate")}>{extra ? t("inFightLabel", { stat: name }) : name}</dt>
          <dd className="flex items-center justify-center gap-1.5 text-lg leading-tight font-bold whitespace-nowrap tabular-nums"><StatIcon k={k} className="size-4.5" />{extra ? extra.join(" + ") : n.toLocaleString(lang)}{k === "crit" ? " %" : ""}</dd>
        </div>
        );
      })}
    </dl>
  );
}

/** Attack and defence side by side for each element, then every other stat the build changes. */
export function SheetStats({ stats }: { stats: Record<string, number> }) {
  const t = useTranslations("Dofus");
  const rest = REST.filter((k) => stats[k]);
  const best = Math.max(...ELEMENTS.map((e) => stats[e.stat] + stats[e.dmg]));
  return (
    <div className="space-y-4">
      <table className="w-full text-sm tabular-nums">
        <caption className="sr-only">{t("elementsTitle")}</caption>
        <thead>
          <tr className="text-xs text-muted-foreground [&>th]:pb-1.5 [&>th]:font-normal">
            <th scope="col" className="text-left">{t("elementsTitle")}</th>
            <th scope="col" className="text-right">{t("elStat")}</th>
            <th scope="col" className="text-right">{t("elDmg")}</th>
            <th scope="col" className="w-[34%] pl-4 text-left">{t("elRes")}</th>
            <th scope="col" className="text-right">{t("elFlat")}</th>
          </tr>
        </thead>
        <tbody>
          {ELEMENTS.map((e) => {
            const res = stats[e.res];
            const main = stats[e.stat] + stats[e.dmg] === best;
            return (
              <tr key={e.id} className="border-t border-border [&>td]:py-2">
                <th scope="row" className="text-left font-medium">
                  <span className="flex items-center gap-2"><StatIcon k={e.icon} className="size-[18px]" />{t(e.id)}</span>
                </th>
                <td className={cn("text-right", main ? "font-bold" : "")}>{stats[e.stat]}</td>
                <td className={cn("text-right", main ? "font-bold" : "")}>{stats[e.dmg]}</td>
                <td className="pl-4">
                  <span className="flex items-center gap-2">
                    <span className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-muted" aria-hidden>
                      <span className="block h-full rounded-full" style={{ width: `${(Math.min(RES_CAP, Math.max(0, res)) / RES_CAP) * 100}%`, background: e.color }} />
                    </span>
                    <span className={cn("w-10 text-right", res < 0 && "text-danger", res > RES_CAP && "font-semibold")} title={res > RES_CAP ? t("capHint", { n: RES_CAP }) : undefined}>{res} %</span>
                  </span>
                </td>
                <td className={cn("text-right", stats[e.flat] < 0 && "text-danger")}>{stats[e.flat]}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <dl className="grid grid-cols-2 gap-x-5 border-t border-border pt-2 text-sm">
          <div className="flex items-center justify-between gap-2 py-1 lg:hidden" title={t("survHint")}>
            <dt className="flex items-center gap-1.5 text-muted-foreground"><StatIcon k="surv" />{t("stat.surv")}</dt>
            <dd className="font-semibold tabular-nums">{survivability(stats)}</dd>
          </div>
          {rest.map((k) => (
            <div key={k} className="flex items-center justify-between gap-2 py-1">
              <dt className="flex min-w-0 items-center gap-1.5 leading-tight text-muted-foreground"><StatIcon k={k} /><span className="min-w-0">{t(`stat.${k}` as "stat.ap")}</span></dt>
              <dd className={cn("shrink-0 font-semibold tabular-nums", stats[k] < 0 && "text-danger")}>{stats[k]}{PERCENT_KEYS.has(k) ? " %" : ""}</dd>
            </div>
          ))}
        </dl>
      <p className="text-xs text-muted-foreground">{t("capNote", { n: RES_CAP })}</p>
    </div>
  );
}

/** What the worn Dofus and legendary items do in a fight, in the game's own words. */
export function SheetPassives({ build, cat }: { build: Build; cat: Catalog }) {
  const t = useTranslations("Dofus");
  const lang = useLocale() as Lang;
  const en = lang === "en";
  const worn = SLOT_IDS.flatMap((s) => {
    const it = build.slots[s] == null ? undefined : cat.itemById.get(build.slots[s] as number);
    return it && PASSIVES[it.i] ? [it] : [];
  });
  return (
    <section className="space-y-3">
      <SectionTitle>{t("passives")}</SectionTitle>
      <p className="text-sm text-muted-foreground">{worn.length ? t("passivesHint") : t("noPassive")}</p>
      {worn.length > 0 && (
        <ul className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
          {worn.map((it) => {
            const p = PASSIVES[it.i];
            return (
              <li key={it.i} className="grid grid-cols-[44px_minmax(0,1fr)] gap-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={itemIcon(it.ic)} alt="" width={44} height={44} loading="lazy" className="size-11 object-contain" />
                <div className="min-w-0 space-y-1 text-sm">
                  <p className="leading-tight font-semibold">{itemName(it, lang)}</p>
                  {(en ? p[3] : p[2]).map((l) => (
                    <p key={l} className="leading-snug text-muted-foreground">{l}</p>
                  ))}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
