"use client";

import { useMemo, useState } from "react";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { Trash2 } from "lucide-react";
import { className as classLabel, type Catalog } from "../catalog-lite";
import { openedAs, freshDraft, elementOf } from "../forge";
import type { Search } from "../history";
import { computeBuild, decodeBuild } from "../model";
import { EL_NAME } from "./forge-goals";
import { StatIcon } from "./stat-icon";

const PAGE = 8;

/** The searches already made, the latest first: touch one to have its build and its goals back. */
export function ForgeHistory({ list, cat, onOpen, onRemove, onClear }: { list: Search[]; cat: Catalog; onOpen: (s: Search) => void; onRemove: (s: Search) => void; onClear: () => void }) {
  const t = useTranslations("Dofus");
  const lang = useLocale() as "fr" | "en";
  const format = useFormatter();
  const [shown, setShown] = useState(PAGE);
  const [sure, setSure] = useState(false);
  const rows = useMemo(() => list.slice(0, shown).flatMap((s) => {
    const b = decodeBuild(s.code, s.at);
    if (!b) return [];
    const cls = cat.classBySlug.get(b.cls);
    const { gear, stats } = computeBuild(b, cat.itemById, cat.setById, cls);
    return [{ s, cls, level: b.level, el: elementOf(openedAs(freshDraft("h"), b, cls)), gear, vit: stats.vit }];
  }), [list, shown, cat]);
  if (!list.length) return <p className="px-1 text-sm text-muted-foreground">{t("historyNone")}</p>;
  return (
    <>
      <p className="px-1 text-sm text-muted-foreground">{t("historyHint")}</p>
      <ul className="grid gap-1.5">
        {rows.map(({ s, cls, level, el, gear, vit }) => (
          <li key={s.code} className="flex items-stretch gap-1.5">
            <button type="button" onClick={() => onOpen(s)} className="flex min-h-14 min-w-0 flex-1 items-center gap-2.5 rounded-lg border border-border bg-card px-2 py-1.5 text-left text-sm hover:border-info/60">
              {cls && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={cls.img} alt="" width={36} height={36} loading="lazy" className="size-9 shrink-0 object-contain" />
              )}
              <span className="min-w-0 flex-1 leading-snug">
                <b className="block">{cls ? classLabel(cls, lang) : t("anyClass")} {t(EL_NAME[el])}, {t("lvl", { n: level })}</b>
                <span className="flex flex-wrap items-center gap-x-2.5 tabular-nums">
                  {(["ap", "mp"] as const).map((k) => <span key={k} className="flex items-center gap-1"><StatIcon k={k} className="size-3.5" />{gear[k]} {t(`stat.${k}`)}</span>)}
                  <span className="flex items-center gap-1"><StatIcon k="vit" className="size-3.5" />{vit.toLocaleString(lang)}</span>
                </span>
                <span className="block text-xs text-muted-foreground">{s.own ? t("historyOwn") : s.met[1] > 0 ? t("goalsMet", { n: s.met[0], of: s.met[1] }) : t("historySearch")}, {format.dateTime(new Date(s.at), { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</span>
              </span>
            </button>
            <button type="button" onClick={() => onRemove(s)} aria-label={t("historyRemove")} title={t("historyRemove")} className="grid w-11 shrink-0 place-items-center rounded-lg border border-border text-muted-foreground hover:text-foreground"><Trash2 className="size-4" aria-hidden /></button>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap justify-between gap-x-4 px-1 text-sm text-muted-foreground">
        {list.length > shown ? <button type="button" onClick={() => setShown((n) => n + 20)} className="min-h-10 underline underline-offset-2">{t("historyMore", { n: list.length - shown })}</button> : <span />}
        <button type="button" onClick={() => (sure ? onClear() : setSure(true))} onBlur={() => setSure(false)} className="min-h-10 underline underline-offset-2">{t(sure ? "historyClearSure" : "historyClear")}</button>
      </div>
    </>
  );
}
