"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { ArrowUp, Footprints } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Event } from "../poutch/duel";
import { EL_STAT, StatIcon } from "./stat-icon";

/** Someone who lost life: its name, its picture, and which side it is on. */
export type Victim = { name: string; img: string; side: 0 | 1; n: number };
/** One line of the fight. `seat`: whose turn it was. */
export type Line = { n: number; turn: number; seat: number; side: 0 | 1; name: string; by: string | null; note: string } & (
  | { kind: "cast"; img: string; ap: number; hurt: number; to: Victim[]; el: Event["el"]; crit: boolean }
  | { kind: "walk"; mp: number }
  /** A trap, a glyph, a poison or a heal at work. */
  | { kind: "effect"; img: string; hurt: number; to: Victim }
  | { kind: "gone"; img: string });

/** Under this many pixels from the top, one is reading the last action. */
const TOP = 24;

/**
 * The fight, newest first. It stays on the last action, unless the player went down to read again: then nothing moves under their eyes,
 * and a button brings them back.
 */
export function FightJournal({ log, nameOf }: { log: Line[]; nameOf: (seat: number) => string }) {
  const t = useTranslations("Dofus");
  const lang = useLocale();
  const num = (n: number) => Math.round(n).toLocaleString(lang);
  const box = useRef<HTMLOListElement>(null);
  const height = useRef(0);
  const [away, setAway] = useState(false);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const grown = el.scrollHeight - height.current;
    height.current = el.scrollHeight;
    if (el.scrollTop > TOP) el.scrollTop += grown;
    else el.scrollTop = 0;
  }, [log]);
  if (!log.length) return <p className="text-sm text-muted-foreground">{t("poutchLogEmpty")}</p>;

  const turns = log.reduce<Line[][]>((all, l) => { const last = all.at(-1); if (last && last[0].turn === l.turn && last[0].seat === l.seat) last.push(l); else all.push([l]); return all; }, []);
  const victim = (v: Victim, icon: string | null, key: number) => (
    <span key={key} className="flex items-center justify-end gap-1">
      {icon && <StatIcon k={icon} className="size-3.5" />}
      <b className={cn("text-[15px] tabular-nums", v.side ? "text-foreground" : "text-[#ff9d8d]")}>−{num(v.n)}</b>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={v.img} alt={v.name} title={v.name} width={20} height={20} className={cn("size-5 rounded-full object-contain ring-1", v.side ? "ring-danger" : "ring-info")} />
    </span>
  );
  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      <ol ref={box} tabIndex={0} aria-label={t("poutchJournal")} onScroll={(e) => setAway(e.currentTarget.scrollTop > TOP)} className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain pr-1 text-sm [overflow-anchor:none]">
        {turns.map((l) => {
          const hurt = l.reduce((n, x) => n + (x.kind === "cast" ? x.hurt : x.kind === "effect" && x.to.side !== x.side ? x.hurt : 0), 0);
          // Plain walks are summed up beside the name of the player: only those that cost something, or of a summon, get a line.
          const plain = (x: Line) => x.kind === "walk" && !x.by && !x.note;
          const steps = l.reduce((n, x) => n + (x.kind === "walk" && !x.by ? x.mp : 0), 0);
          return (
            <li key={`${l[0].turn}.${l[0].seat}`} className="pb-1.5">
              <p className="sticky top-0 z-[1] flex items-center gap-2 bg-[#160d12] py-1 leading-tight font-semibold">
                <span className={cn("min-w-0 truncate", l[0].side ? "text-[#ff9d8d]" : l[0].seat ? "text-[#7fdcea]" : "text-info-text")}>{t("koliTurnOf", { n: l[0].turn, name: nameOf(l[0].seat) })}</span>
                {steps > 0 && <span className="flex shrink-0 items-center gap-1 text-xs font-normal text-muted-foreground tabular-nums"><Footprints className="size-3" aria-hidden /><span className="sr-only">{t("poutchWalked")} </span>{steps} {t("stat.mp")}</span>}
                {hurt > 0 && <span className="ml-auto shrink-0 text-xs text-muted-foreground tabular-nums">{t("koliTurnTotal", { n: num(hurt) })}</span>}
              </p>
              <ul>
                {l.filter((x) => !plain(x)).map((x) => (
                  <li key={x.n} className="flex items-start gap-2 py-1">
                    {x.kind === "walk" ? <span className="grid w-6 shrink-0 place-items-center pt-0.5 text-muted-foreground"><Footprints className="size-3.5" aria-hidden /></span>
                      // eslint-disable-next-line @next/next/no-img-element
                      : <img src={x.img} alt="" width={24} height={24} className={cn("size-6 shrink-0 rounded object-contain", x.kind === "gone" && "opacity-60 grayscale")} />}
                    <span className={cn("min-w-0 flex-1 leading-tight", x.kind === "walk" ? "pt-0.5 text-xs text-muted-foreground" : "pt-[3px]")}>
                      <span className="wrap-anywhere">{x.kind === "walk" ? (<><span className="sr-only">{t("poutchWalked")} </span>{x.by ?? nameOf(x.seat)}</>) : x.kind === "gone" ? t("poutchGone", { name: x.name }) : <span className="font-medium">{x.name}</span>}</span>
                      {(x.kind === "cast" || x.kind === "walk") && <span className="text-xs whitespace-nowrap text-muted-foreground tabular-nums"> {x.kind === "cast" ? `${x.ap} ${t("stat.ap")}` : `${x.mp} ${t("stat.mp")}`}</span>}
                      {x.kind === "cast" && x.crit && <b className="block text-xs text-[#ffd98a]">{t("koliCrit")}</b>}
                      {(x.note || (x.kind !== "walk" && x.by)) && <span className="block text-xs text-muted-foreground">{[x.kind !== "walk" && x.by, x.note].filter(Boolean).join(", ")}</span>}
                    </span>
                    {x.kind === "cast" && x.to.length > 0 && <span className="shrink-0 space-y-0.5">{x.to.map((v, i) => victim(v, x.el ? EL_STAT[x.el] : "pushDmg", i))}</span>}
                    {x.kind === "effect" && x.hurt > 0 && <span className="shrink-0">{victim(x.to, null, 0)}</span>}
                  </li>
                ))}
              </ul>
            </li>
          );
        })}
      </ol>
      {away && <button type="button" onClick={() => box.current?.scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" })} className="absolute bottom-1 left-1/2 z-10 flex min-h-9 -translate-x-1/2 items-center gap-1.5 rounded-full bg-info px-3 text-xs font-semibold whitespace-nowrap text-white shadow-lg"><ArrowUp className="size-3.5" aria-hidden />{t("koliLastAction")}</button>}
    </div>
  );
}
