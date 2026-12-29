"use client";

/* What the search found: three builds that differ, each with what it does best, and the others behind a touch. */
import { useState } from "react";
import { useTranslations } from "next-intl";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { strongPoints } from "../forge";
import { PERCENT_KEYS } from "../model";
import { threeOf, type SolvedBuild } from "../solver";
import { StatIcon } from "./stat-icon";

export function ForgeProposals({ list, at, asked, onShow }: { /** The stats of the goals. */ asked: string[]; list: SolvedBuild[]; /** The one worn. */ at: number; onShow: (i: number) => void }) {
  const t = useTranslations("Dofus");
  const [all, setAll] = useState(false);
  const first = threeOf(list);
  const rest = list.filter((b) => !first.includes(b));
  const open = all || rest.includes(list[at]);
  const row = (b: SolvedBuild, n: number) => {
    const on = list[at] === b;
    const others = n ? [first[0]] : first.slice(1);
    return (
      <li key={list.indexOf(b)}>
        <button type="button" aria-pressed={on} onClick={() => onShow(list.indexOf(b))} className={cn("flex min-h-12 w-full items-center gap-3 rounded-xl border px-3 py-1.5 text-left", on ? "border-info bg-info/10" : "border-border bg-card hover:border-info/60")}>
          <span className={cn("grid size-7 shrink-0 place-items-center rounded-full text-sm font-bold tabular-nums", on ? "bg-info text-background" : "bg-muted")}>{n + 1}</span>
          <span className="min-w-0 flex-1 text-sm leading-tight">
            <b className="block">{n === 0 ? t("propBest") : t(n < 3 ? "propOther" : "propClose")}</b>
            <span className="mt-0.5 flex flex-wrap gap-x-3 gap-y-0.5 text-[13px] text-muted-foreground">
              {strongPoints(b, others, asked).map((x) => <span key={x.stat} className="inline-flex items-center gap-1"><StatIcon k={x.stat} className="size-3.5" />+{x.more}{PERCENT_KEYS.has(x.stat) ? " %" : ""} {t(`stat.${x.stat}` as "stat.ap")}</span>)}
            </span>
          </span>
        </button>
      </li>
    );
  };
  return (
    <section aria-label={t("propTitle")} className="space-y-1.5">
      <ol className="grid gap-1.5">{first.map(row)}{open && rest.map((b, i) => row(b, first.length + i))}</ol>
      {rest.length > 0 && !open && <button type="button" onClick={() => setAll(true)} className="flex min-h-11 w-full items-center justify-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground">{t("propMore", { n: rest.length })}<ChevronDown className="size-4" aria-hidden /></button>}
    </section>
  );
}
