"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";
import { handRange, MAGEABLE, type Hand } from "../mage";
import { PERCENT_KEYS, STAT_BY_ID, STAT_KEYS, type Effect, type Item, type Roll } from "../model";
import { StatIcon } from "./stat-icon";

const ids = Object.entries(STAT_BY_ID).map(([id, k]) => [Number(id), k] as const).sort((a, b) => STAT_KEYS.indexOf(a[1]) - STAT_KEYS.indexOf(b[1]));
const read = (e: Effect | undefined, roll: Roll) => (!e ? 0 : roll === "max" ? e[2] : roll === "min" ? e[1] : Math.round((e[1] + e[2]) / 2));

/** One value: what is typed counts once the field is left, or Enter pressed, and stops at the limits. */
function Value({ n, lo, hi, label, on, onChange }: { n: number; lo: number; hi: number; label: string; on: boolean; onChange: (n: number) => void }) {
  const [text, setText] = useState<string | null>(null);
  const done = () => {
    const v = Math.round(Number(text));
    if (text !== null && text.trim() !== "" && Number.isFinite(v)) { const to = Math.min(hi, Math.max(lo, v)); if (to !== n) onChange(to); }
    setText(null);
  };
  return (
    <input
      type="text" inputMode={lo < 0 ? "text" : "numeric"} value={text ?? String(n)} aria-label={label} onFocus={(e) => { setText(String(n)); const el = e.currentTarget; requestAnimationFrame(() => el.select()); }}
      onChange={(e) => setText(e.target.value.replace(/[^\d-]/g, "").slice(0, 5))} onBlur={done} onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
      className={cn("h-11 w-20 shrink-0 rounded-lg border bg-card px-2 text-center text-base font-semibold tabular-nums", on ? "border-info bg-info/15" : "border-border")}
    />
  );
}

/** The lines of a worn piece, to be typed as they are on the player's own item. `made`: the lines as La Forge counts them. */
export function HandLines({ item, made, after, hand, roll, onHand }: { item: Item; made: Effect[]; after: Effect[]; hand?: Hand; roll: Roll; onHand: (id: number | null, n: number | null) => void }) {
  const t = useTranslations("Dofus");
  const name = (id: number) => t(`stat.${STAT_BY_ID[id]}` as "stat.ap");
  const typed = new Set(hand?.map((x) => x[0]));
  const lines = after.flatMap((e) => { const r = STAT_BY_ID[e[0]] ? handRange(item, made, e[0]) : null; return r && (r[0] !== r[1] || typed.has(e[0])) ? [{ id: e[0], n: read(e, roll), r }] : []; });
  const more = MAGEABLE.has(item.k) ? ids.filter(([id]) => !after.some((e) => e[0] === id) && handRange(item, made, id)) : [];
  if (!lines.length && !more.length) return null;
  return (
    <details className="group rounded-xl border border-border bg-background p-3" open={!!hand}>
      <summary className="flex min-h-7 cursor-pointer items-center justify-between text-sm font-medium"><span>{t("handTitle")}</span>{hand && <span className="text-[13px] font-normal text-info-text">{t("handOn", { n: hand.length })}</span>}</summary>
      <p className="mt-1.5 text-[13px] text-muted-foreground">{t("handHint")}</p>
      <ul className="mt-1.5 divide-y divide-border">
        {lines.map(({ id, n, r }) => {
          const unit = PERCENT_KEYS.has(STAT_BY_ID[id]) ? " %" : "";
          const was = read(made.find((e) => e[0] === id), roll);
          return (
            <li key={id} className="flex items-center gap-2 py-1.5">
              <StatIcon k={STAT_BY_ID[id]} />
              <span className="min-w-0 flex-1 text-sm leading-tight">{name(id)}{unit}<span className="block text-xs text-muted-foreground">{t("handRange", { lo: r[0], hi: r[1] })}</span></span>
              {typed.has(id) && <button type="button" onClick={() => onHand(id, null)} aria-label={`${name(id)} : ${t("handOne", { n: was })}`} title={t("handOne", { n: was })} className="grid size-10 shrink-0 place-items-center rounded-lg text-muted-foreground hover:text-foreground"><RotateCcw className="size-4" aria-hidden /></button>}
              <Value n={n} lo={r[0]} hi={r[1]} label={name(id)} on={typed.has(id)} onChange={(v) => onHand(id, v === was ? null : v)} />
            </li>
          );
        })}
      </ul>
      {more.length > 0 && (
        <select value="" aria-label={t("handAdd")} onChange={(e) => { const id = Number(e.target.value); if (id) onHand(id, 1); }} className="mt-1.5 h-11 w-full rounded-lg border border-border bg-card px-3 text-sm">
          <option value="">{t("handAdd")}</option>
          {more.map(([id]) => <option key={id} value={id}>{name(id)}{PERCENT_KEYS.has(STAT_BY_ID[id]) ? " %" : ""}</option>)}
        </select>
      )}
      {hand && <button type="button" onClick={() => onHand(null, null)} className="mt-1 min-h-10 text-sm underline underline-offset-2">{t("handReset")}</button>}
    </details>
  );
}
