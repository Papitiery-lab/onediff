"use client";

/* The Lance of the Forgelance on the screen: where it is, what each spell does with it, and its drawing. */
import { useState } from "react";
import { useTranslations } from "next-intl";
import { ArrowDownToLine, ChevronDown, Crosshair, Hand, MoonStar, Undo2, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { elementOf, type Attacker } from "../poutch/damage";
import { deedsOf, type Deed, type Grip } from "../poutch/lance";
import type { SimSpell } from "../poutch/spells";
import { range as span } from "../spell-damage";

const DEED: Record<Deed, LucideIcon> = { lays: ArrowDownToLine, from: Crosshair, back: Undo2 };

/** What the spell does with the Lance, small, on its icon. */
export const LanceMarks = ({ deeds }: { deeds: Deed[] }) => (
  <span className="absolute bottom-0 left-0 flex overflow-hidden rounded-tr-md bg-[#f3cf7a] text-[#3a2405]" aria-hidden>
    {deeds.slice(0, 2).map((k) => { const Icon = DEED[k]; return <span key={k} className="grid size-3.5 place-items-center"><Icon className="size-2.5" strokeWidth={3} /></span>; })}
  </span>
);

/** The Lance standing in the ground, drawn by 1DIFF. */
export const LanceFigure = ({ foe }: { foe: boolean }) => (
  <g stroke="#2a1a12" strokeWidth={1.3} strokeLinejoin="round" strokeLinecap="round">
    <ellipse cy={0.5} rx={11} ry={4.6} fill="#000" opacity={0.32} stroke="none" />
    <path d="M-7 1L-4 -4H4L7 1C4 3.4 -4 3.4 -7 1Z" fill="#7d5a3a" />
    <g transform="rotate(9)">
      <path d="M-1.5 -2V-31H1.5V-2Z" fill="#8a5a33" />
      <path d="M1.4 -29C8 -31 10 -26 15 -28L13 -19C9 -17.6 6 -21 1.4 -19Z" fill={foe ? "#d8432f" : "#2f7be0"} />
      <path d="M-4.6 -30.6H4.6L3 -33.6H-3Z" fill="#d9a441" />
      <path d="M0 -50L5 -39L2 -33.6H-2L-5 -39Z" fill="#dfe6ee" />
      <path d="M0 -50L5 -39L2 -33.6H0Z" fill="#9fb0c2" stroke="none" />
    </g>
  </g>
);

const GRIP: Record<Grip, { icon: LucideIcon; look: string }> = {
  hand: { icon: Hand, look: "border-[#f3cf7a]/70 bg-[#4a3410]/80" },
  beside: { icon: Hand, look: "border-dashed border-[#f3cf7a] bg-[#4a3410]/60" },
  ground: { icon: ArrowDownToLine, look: "border-info bg-[#17305c]/85" },
  away: { icon: MoonStar, look: "border-[#a86fd0] bg-[#3a2350]/85" },
};

/** Where the Lance is, always in sight over the spells. Touched, it tells how the Lance works and what the marks on the spells mean. */
export function LanceState({ grip }: { grip: Grip }) {
  const t = useTranslations("Dofus");
  const [open, setOpen] = useState(false);
  const { icon: Icon, look } = GRIP[grip];
  return (
    <div className="relative w-full">
      {open && (
        <div className="absolute inset-x-0 bottom-full z-20 mb-1.5 max-h-[60dvh] max-w-xl space-y-2 overflow-y-auto overscroll-contain rounded-xl border border-white/20 bg-[#160d12] p-3 text-[13px] leading-snug shadow-xl">
          <h3 className="text-sm font-bold">{t("lanceHow")}</h3>
          <ol className="list-decimal space-y-1 pl-5">{([1, 2, 3, 4] as const).map((n) => <li key={n}>{t(`lanceRule_${n}`)}</li>)}</ol>
          <ul className="grid gap-1.5 border-t border-white/10 pt-2">
            {(["lays", "from", "back"] as const).map((k) => { const Mark = DEED[k]; return <li key={k} className="flex items-center gap-2"><span className="grid size-5 shrink-0 place-items-center rounded bg-[#f3cf7a] text-[#3a2405]" aria-hidden><Mark className="size-3.5" strokeWidth={3} /></span>{t(`lanceDeed_${k}`)}</li>; })}
          </ul>
        </div>
      )}
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className={cn("flex min-h-11 w-full items-center gap-2 rounded-lg border px-2.5 py-1 text-left leading-tight lg:min-h-9", look)}>
        <Icon className="size-4 shrink-0 text-[#f3cf7a]" aria-hidden />
        <span className="min-w-0 flex-1 text-[13px]" aria-live="polite"><b>{t(`lanceGrip_${grip}`)}</b><span className="text-xs text-white/80 max-lg:block lg:ml-2">{t(`lanceSay_${grip}`)}</span></span>
        <span className="sr-only">{t("lanceHow")}</span>
        <ChevronDown className={cn("size-4 shrink-0 transition-transform", !open && "rotate-180")} aria-hidden />
      </button>
    </div>
  );
}

/** What a spell does with the Lance, in words. */
export function LanceNotes({ spell, atk }: { spell: SimSpell; atk: Attacker }) {
  const t = useTranslations("Dofus");
  const l = spell.lance;
  if (!l) return null;
  const el = (h: { el: "f" | "w" | "a" | "e" | "b" | "n" | "z" }) => t(`poutchEl_${elementOf(h.el, atk.chars)}`);
  const lays = deedsOf(spell).includes("lays");
  const lines: [Deed | null, string][] = [
    [l.use === "any" || l.use === "hand" ? null : "from", t(`lanceUse_${l.use}`)],
    ...(lays && l.use !== "fetch" ? [["lays", t("lanceLays")] as [Deed, string]] : []),
    ...(l.back && l.use !== "fetch" ? [["back", t(l.back === "always" ? "lanceBacks" : "lanceBacksAimed")] as [Deed, string]] : []),
    ...(l.riposte ? [[null, t("lanceRiposte", { n: span(l.riposte.hit), el: el(l.riposte.hit), push: l.riposte.push })] as [null, string]] : []),
    ...(l.burst ? [[null, t("lanceBurst", { n: span(l.burst), el: el(l.burst) })] as [null, string]] : []),
    ...(l.line && l.around ? [[null, t("lanceLine", { n: span(l.line), m: span(l.around) })] as [null, string]] : []),
    ...(l.circle ? [[null, t("lanceCircle", { n: span(l.circle.hit), el: el(l.circle.hit), pull: l.circle.pull })] as [null, string]] : []),
    ...(l.bounce ? [[null, t("lanceBounce", { n: l.bounce })] as [null, string]] : []),
    ...(l.eclipse ? [[null, t("lanceEclipse")] as [null, string]] : []),
  ];
  return (
    <ul className="space-y-1 rounded-lg border border-[#f3cf7a]/40 bg-[#4a3410]/40 p-2 text-[13px] leading-snug" aria-label={t("lance")}>
      {lines.map(([k, text]) => { const Icon = k ? DEED[k] : Hand; return <li key={text} className="flex items-start gap-1.5"><Icon className={cn("mt-0.5 size-3.5 shrink-0 text-[#f3cf7a]", !k && "opacity-60")} aria-hidden />{text}</li>; })}
    </ul>
  );
}
