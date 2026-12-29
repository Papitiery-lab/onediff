"use client";

/* The life and the pain (Souffrance) of the Sacrieur on the screen. */
import { useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { DEEP, PAIN } from "../poutch/blood";
import { StatIcon } from "./stat-icon";

/** Shares of its life the player can start the training from. */
const SHARES = [100, 80, 60, 40, 20, 5];

/** Ten small steps, filled as the pain grows. From the sixth on, several spells are stronger. */
export const PainSteps = ({ level, className }: { level: number; className?: string }) => (
  <span className={cn("flex gap-0.5", className)} aria-hidden>
    {PAIN.slice(1).map((_, i) => <span key={i} className={cn("h-1.5 flex-1 rounded-sm", i + 1 === DEEP && "ml-1", i < level ? (level >= DEEP ? "bg-[#ff5d4d]" : "bg-[#e08a7f]") : "bg-white/20")} />)}
  </span>
);

/** Its life and its pain, always in sight over the spells. Touched, it tells how the pain works; at the dummy, `onLife` lets the player choose the life left. */
export function PainState({ level, hp, max, onLife }: { level: number; hp: number; max: number; onLife?: (pct: number) => void }) {
  const t = useTranslations("Dofus");
  const lang = useLocale();
  const [open, setOpen] = useState(false);
  const pct = PAIN[level];
  const box = useRef<HTMLDivElement>(null);
  // A spell picked, a cell touched or Escape: the board comes back in sight.
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const leave = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("pointerdown", away, true);
    document.addEventListener("keydown", leave);
    return () => { document.removeEventListener("pointerdown", away, true); document.removeEventListener("keydown", leave); };
  }, [open]);
  return (
    <div ref={box} className="relative w-full">
      {open && (
        <div className="absolute inset-x-0 bottom-full z-20 mb-1.5 max-h-[60dvh] max-w-xl space-y-2 overflow-y-auto overscroll-contain rounded-xl border border-white/20 bg-[#160d12] p-3 text-[13px] leading-snug shadow-xl">
          {onLife && (
            <div className="space-y-1.5 border-b border-white/10 pb-2.5">
              <h3 id="pain-life" className="text-sm font-bold">{t("painLife")}</h3>
              <div role="group" aria-labelledby="pain-life" className="grid grid-cols-6 gap-1.5">
                {SHARES.map((n) => <button key={n} type="button" onClick={() => { onLife(n); setOpen(false); }} className="h-11 rounded-lg border border-white/25 text-sm font-semibold tabular-nums hover:bg-white/10">{n} %</button>)}
              </div>
              <p className="text-xs text-white/75">{t("painLifeNote")}</p>
            </div>
          )}
          <h3 className="text-sm font-bold">{t("painHow")}</h3>
          <ul className="list-disc space-y-1 pl-5">{([1, 2, 3] as const).map((n) => <li key={n}>{t(`painRule_${n}`)}</li>)}</ul>
          <table className="w-full text-center text-xs tabular-nums">
            <tbody>
              <tr><th scope="row" className="py-1 pr-1 text-left font-normal text-white/75">{t("pain")}</th>{PAIN.map((_, i) => <td key={i} className={cn("rounded-t", i === level && "bg-[#7a1f1a] font-bold")}>{i}</td>)}</tr>
              <tr className="border-t border-white/10"><th scope="row" className="py-1 pr-1 text-left font-normal text-white/75">±%</th>{PAIN.map((n, i) => <td key={i} className={cn("rounded-b", i === level && "bg-[#7a1f1a] font-bold")}>{n}</td>)}</tr>
            </tbody>
          </table>
        </div>
      )}
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className={cn("flex min-h-11 w-full items-center gap-2 rounded-lg border px-2.5 py-1 text-left leading-tight lg:min-h-9", level >= DEEP ? "border-[#ff5d4d] bg-[#5a1512]/85" : "border-[#e08a7f]/60 bg-[#3d1a18]/85")}>
        <StatIcon k="vit" className="size-4 shrink-0" />
        <span className="min-w-0 flex-1 text-[13px]" aria-live="polite">
          <span className="flex flex-wrap items-baseline justify-between gap-x-2"><b>{t("painLevel", { n: level })}</b><span className="text-xs tabular-nums text-white/85">{hp.toLocaleString(lang)} / {max.toLocaleString(lang)} {t("poutchHp")}</span></span>
          <PainSteps level={level} className="my-1 max-w-md" />
          <span className="block text-xs text-white/85">{pct ? t("painSay", { n: pct }) : t("painNone")}</span>
        </span>
        {onLife && <span className="shrink-0 text-xs font-semibold text-info-text">{t("painChange")}</span>}
        <span className="sr-only">{t("painHow")}</span>
        <ChevronDown className={cn("size-4 shrink-0 transition-transform", !open && "rotate-180")} aria-hidden />
      </button>
    </div>
  );
}
