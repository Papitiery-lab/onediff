"use client";

/* What two builds deal, spell by spell, on a target that resists more or less. */
import { useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { SectionTitle } from "@/components/common/section-title";
import type { Catalog } from "../catalog-lite";
import { spellRows, type SpellRow } from "../compare-spells";
import type { Build } from "../model";
import { EL_STAT, StatIcon } from "./stat-icon";
import { SegmentedButtons } from "./ui";

const FIRST = 6;
/** Resistances of the Poutch, of a fighter who has some, and of one at the cap. */
const TARGETS = [["0", "cmpTarget0"], ["25", "cmpTarget25"], ["50", "cmpTarget50"]] as const;

export function CompareSpells({ a, b, names, cat }: { a: Build; b: Build; names: [string, string]; cat: Catalog }) {
  const t = useTranslations("Dofus");
  const lang = useLocale();
  const en = lang === "en" ? 1 : 0;
  const [resist, setResist] = useState<"0" | "25" | "50">("0");
  const [passives, setPassives] = useState(true);
  const [all, setAll] = useState(false);
  const { rows, weapons, gap } = useMemo(() => spellRows(a, b, cat, { resist: Number(resist), passives }), [a, b, cat, resist, passives]);
  const shown = all ? rows : rows.slice(0, FIRST);
  const num = (n: number) => n.toLocaleString(lang);
  const cell = (v: number | null, other: number | null, right: boolean, ap: number) => (
    <td className={cn("w-[27%] py-2 align-middle tabular-nums", right ? "text-right" : "text-left", v !== null && other !== null && v > other ? "font-bold" : v === null || (other !== null && v < other) ? "text-muted-foreground" : "")}>
      {v === null ? <span aria-label={t("cmpNoSpell")}>–</span> : (
        <span className={cn("inline-flex flex-wrap items-baseline gap-x-1.5", right && "flex-row-reverse")}>
          {num(v)}
          {other !== null && v > other && other > 0 && <span className="text-xs font-semibold text-success">+{Math.round((v / other - 1) * 100) || "<1"} %</span>}
          <span className="w-full text-xs font-normal text-muted-foreground">{t("cmpPerAp", { n: num(Math.round(v / ap)) })}</span>
        </span>
      )}
    </td>
  );
  const row = ({ spell, el, a: va, b: vb }: SpellRow) => (
    <tr key={spell.id} className="border-t border-border first:border-t-0">
      {cell(va, vb, false, spell.ap)}
      <th scope="row" className="px-1 py-2 text-center text-sm leading-tight font-normal">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={spell.img} alt="" width={36} height={36} loading="lazy" className="mx-auto size-9 rounded-md object-contain" />
        <span className="mt-1 block">{spell.name[en]}</span>
        <span className="mt-0.5 inline-flex items-center gap-1 text-xs text-muted-foreground"><StatIcon k={EL_STAT[el]} className="size-3.5" /><StatIcon k="ap" className="size-3.5" />{spell.ap}</span>
      </th>
      {cell(vb, va, true, spell.ap)}
    </tr>
  );
  if (!rows.length && !weapons.length) return null;
  return (
    <section className="space-y-3">
      <SectionTitle>{t("cmpSpells")}</SectionTitle>
      <SegmentedButtons label={t("cmpTarget")} value={resist} onChange={setResist} items={TARGETS.map(([id, k]) => ({ id, label: t(k) }))} />
      <label className="flex min-h-10 items-center gap-2 text-sm"><input type="checkbox" checked={passives} onChange={(e) => setPassives(e.target.checked)} className="size-4" /> {t("cmpPassives")}</label>
      {gap !== null && <p className="text-base font-bold" aria-live="polite">{gap === 0 ? t("cmpGapNone") : t("cmpGap", { name: names[gap > 0 ? 1 : 0], n: gap > 0 ? gap : Math.round((1 / (1 + gap / 100) - 1) * 100) })}</p>}
      <div className="rounded-xl border border-border bg-card px-3 py-1">
        <table className="w-full table-fixed text-sm"><tbody>{weapons.map(row)}{shown.map(row)}</tbody></table>
        {rows.length > FIRST && !all && <button type="button" onClick={() => setAll(true)} className="flex min-h-11 w-full items-center justify-center gap-1.5 border-t border-border text-sm font-medium text-muted-foreground hover:text-foreground">{t("cmpMoreSpells", { n: rows.length - FIRST })}<ChevronDown className="size-4" aria-hidden /></button>}
      </div>
      <p className="text-xs text-muted-foreground">{t("cmpSpellsNote")}</p>
    </section>
  );
}
