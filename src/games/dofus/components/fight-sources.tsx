"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { SOURCES, sourcesOf, type Fight, type Source, type Split } from "../fights";
import { StatIcon } from "./stat-icon";
import type { ClassOpt } from "./ui";

const ICON: Record<Source, string> = { direct: "dmg", poison: "poison", push: "pushDmg", ground: "trapDmg", summon: "summons" };
const NAME = { direct: "srcDirect", poison: "srcPoison", push: "srcPush", ground: "srcGround", summon: "srcSummon" } as const;
const SHOWN = 8;
const shareOf = (split: Split) => sourcesOf([{ facts: { split } } as Fight])?.share;
/** A source that weighs less than half a percent is still there. */
const percent = (share: number, some: boolean) => (share ? `${share} %` : some ? "< 1 %" : "–");

/** One fight in a line: « Push 98 % · Hits 2 % », the largest first. */
export function SourceLine({ split }: { split: Split }) {
  const t = useTranslations("Dofus");
  const share = shareOf(split);
  if (!share) return null;
  return (
    <p className="flex flex-wrap gap-x-3 gap-y-1 tabular-nums">
      {SOURCES.filter((k) => split[k]).sort((a, b) => split[b] - split[a]).map((k) => <span key={k} className="inline-flex items-center gap-1"><StatIcon k={ICON[k]} />{t(NAME[k])} {percent(share[k], true)}</span>)}
    </p>
  );
}

/** Where the damage of the player comes from: on the whole, then fight after fight. Only the sources they use. */
export function FightSources({ fights, classes }: { fights: Fight[]; classes: ClassOpt[] }) {
  const t = useTranslations("Dofus");
  const all = sourcesOf(fights);
  if (!all) return null;
  const told = fights.filter((f) => f.facts?.split);
  const used = SOURCES.filter((k) => told.some((f) => f.facts!.split![k]));
  const head = (slug: string, i: number) => {
    const c = classes.find((x) => x.slug === slug);
    // eslint-disable-next-line @next/next/no-img-element
    return c ? <img key={i} src={c.img} alt={c.name} title={c.name} width={20} height={20} loading="lazy" className="size-5 shrink-0 rounded bg-muted object-contain" /> : <span key={i}>?</span>;
  };
  const row = (key: string, name: ReactNode, l: Fight[], strong = false) => {
    const s = sourcesOf(l);
    if (!s) return null;
    const top = Math.max(...used.map((k) => s.share[k]));
    return (
      <tr key={key} className={cn("border-t border-border text-right", strong && "font-semibold")}>
        <th scope="row" className="py-1.5 pr-2 text-left font-normal">{name}</th>
        {used.map((k) => <td key={k} className={cn("py-1.5 pl-2", s.share[k] === top ? "font-semibold" : "text-muted-foreground")}>{percent(s.share[k], l.some((f) => f.facts?.split?.[k]))}</td>)}
      </tr>
    );
  };
  const both = told.some((f) => f.win) && told.some((f) => !f.win);
  return (
    <section className="space-y-2 rounded-xl border border-border bg-card p-4">
      <h3 className="text-sm font-semibold">{t("srcTitle")}</h3>
      <table className="w-full text-sm tabular-nums">
        <thead>
          <tr className="text-right align-bottom text-xs text-muted-foreground">
            <td />
            {used.map((k) => <th key={k} scope="col" className="py-1 pl-2 font-medium"><span className="inline-flex flex-col items-end gap-0.5"><StatIcon k={ICON[k]} />{t(NAME[k])}</span></th>)}
          </tr>
        </thead>
        <tbody>
          {told.length > 1 && row("all", t("srcAll", { n: all.n }), told, true)}
          {both && row("won", t("paceWins"), told.filter((f) => f.win))}
          {both && row("lost", t("paceLosses"), told.filter((f) => !f.win))}
          {told.slice(0, SHOWN).map((f) => row(f.id, (
            <span className="flex flex-wrap items-center gap-1">
              <span className={cn("grid size-5 shrink-0 place-items-center rounded text-xs font-bold", f.win ? "bg-brand text-on-brand" : "bg-muted text-muted-foreground")}>{t(f.win ? "winsShort" : "lossesShort")}</span>
              <span className="sr-only">{t("versus")}</span>
              {(f.opp.some(Boolean) ? f.opp.filter(Boolean) : [""]).map(head)}
            </span>
          ), [f]))}
        </tbody>
      </table>
    </section>
  );
}
