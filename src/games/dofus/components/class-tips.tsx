"use client";

import { useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { ExternalLink } from "lucide-react";
import { cn } from "@/lib/utils";
import type { TipKind } from "../advice";
import type { ClassOpt } from "./ui";

export type ShownTip = { kind: TipKind | "against"; title?: string; text: string; steps?: string[]; level: 0 | 1 | 2; /** The other class: the one faced, or the one that plays. */ cls?: ClassOpt; player: string; url: string };

const FIRST = 6;

/** The advice of the best players of a class, one subject at a time. */
export function ClassTips({ tips, creator, name }: { tips: ShownTip[]; creator: string; /** The class of the page. */ name: string }) {
  const t = useTranslations("Dofus");
  const kinds = [...new Set(tips.map((x) => x.kind))];
  const [kind, setKind] = useState(kinds[0]);
  const [all, setAll] = useState(false);
  const list = tips.filter((x) => x.kind === kind);
  const row = useRef<HTMLDivElement>(null);
  // A button that would only reveal one more tip is not worth a tap.
  const short = list.length > FIRST + 1 && !all;
  const shown = short ? list.slice(0, FIRST) : list;
  /** Only the row scrolls, never the page. */
  const pick = (k: ShownTip["kind"], el: HTMLElement) => {
    setKind(k);
    setAll(false);
    const box = row.current;
    if (box) box.scrollTo({ left: el.offsetLeft - (box.clientWidth - el.offsetWidth) / 2, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };
  return (
    <div className="space-y-3">
      <div ref={row} role="group" aria-label={t("tipsTitle")} className="relative -mx-4 flex gap-2 overflow-x-auto px-4 py-0.5 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
        {kinds.map((k) => (
          <button key={k} type="button" aria-pressed={k === kind} onClick={(e) => pick(k, e.currentTarget)} className={cn("inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-lg border px-3 text-sm font-semibold", k === kind ? "border-info bg-info/15 text-info-text" : "border-border hover:border-info/50")}>
            {t(`tip_${k}`, { name })} <span className="font-normal text-muted-foreground tabular-nums">{tips.filter((x) => x.kind === k).length}</span>
          </button>
        ))}
      </div>
      <ul className="grid gap-3 md:grid-cols-2">
        {shown.map((x, i) => (
          <li key={`${kind}${i}`} className="flex flex-col gap-2 rounded-xl border border-border bg-card p-4">
            <div className="flex items-start gap-2.5">
              {x.cls && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={x.cls.img} alt="" width={36} height={36} loading="lazy" className="size-9 shrink-0 object-contain" />
              )}
              <div className="min-w-0 flex-1">
                {x.cls && x.title && x.kind === "against" && <p className="text-xs font-semibold text-muted-foreground">{t("tipBy", { name: x.cls.name })}</p>}
                {(x.title || x.cls) && <h3 className="leading-snug font-bold">{x.title ?? t(x.kind === "against" ? "tipBy" : "tipVs", { name: x.cls!.name })}</h3>}
              </div>
              {x.level !== 1 && <span className={cn("shrink-0 rounded-full border px-2 py-0.5 text-xs font-medium", x.level ? "border-border text-muted-foreground" : "border-info/50 text-info-text")}>{t(x.level ? "tipHard" : "tipEasy")}</span>}
            </div>
            <p className="text-sm leading-relaxed">{x.text}</p>
            {x.steps && <ol className="list-decimal space-y-1 pl-5 text-sm marker:font-semibold marker:text-info-text">{x.steps.map((s) => <li key={s}>{s}</li>)}</ol>}
            <a href={x.url} target="_blank" rel="noopener noreferrer nofollow" className="mt-auto inline-flex min-h-8 items-center gap-1 self-start text-xs text-muted-foreground underline underline-offset-2 hover:text-foreground">
              {t("tipSource")} {x.player}, {creator}<ExternalLink className="size-3" aria-hidden />
            </a>
          </li>
        ))}
      </ul>
      {short && <button type="button" onClick={() => setAll(true)} className="h-11 w-full rounded-lg border border-border px-4 text-sm font-semibold hover:border-info/50 sm:w-auto">{t("tipsAll", { n: list.length })}</button>}
      <p className="text-xs text-muted-foreground">{t("tipsNote")}</p>
    </div>
  );
}
