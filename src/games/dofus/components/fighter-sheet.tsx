"use client";

/* What a fighter is worth right now, bonuses and losses of the fight included. */
import { useLocale, useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { PAIN } from "../poutch/blood";
import type { Element } from "../poutch/damage";
import type { Held, Unit } from "../poutch/duel";
import type { Sheet } from "../poutch/sheet";
import { BONUS_ICON, isBad, tidy, useBonusText } from "./spell-bar";
import { PainSteps } from "./blood-ui";
import { EL_STAT, StatIcon, StatText } from "./stat-icon";

const ELS: Element[] = ["neutral", "earth", "fire", "water", "air"];

export function FighterSheet({ unit: u, sheet, active, points, room, name, gear, img, dofus = [] }: {
  /** What it wears in its six Dofus places. */ dofus?: { name: string; img: string }[];
  unit: Unit; /** Only for a player. */ sheet: Sheet | null; active: Held[]; /** AP and MP to show. */ points: { ap: number; mp: number }; /** Summons it can still call. */ room: number | null; name: string; gear?: string; img: string;
}) {
  const t = useTranslations("Dofus");
  const lang = useLocale();
  const num = (n: number) => Math.round(n).toLocaleString(lang);
  const { buffText, whenText } = useBonusText();
  const rows: [string, (e: Element) => number, string][] = [
    [t("koliSheetRes"), (e) => Math.min(50, u.res.resistPct[e]), " %"],
    [t("koliSheetFlat"), (e) => u.res.resistFlat[e], ""],
    [t("koliSheetChar"), (e) => u.atk.chars[e], ""],
    [t("koliSheetDmg"), (e) => u.atk.damage + u.atk.elementDamage[e], ""],
  ];
  const always: [string, number][] = [["lock", u.aid.lock], ["flee", u.aid.flee], ["apDodge", u.aid.apDodge], ["mpDodge", u.aid.mpDodge], ["critRes", u.critRes], ["pushRes", u.res.resistPush ?? 0]];
  const some: [string, number, boolean?][] = [
    ["apLoss", u.aid.apLoss], ["mpLoss", u.aid.mpLoss], ["power", u.atk.power], ["heal", u.aid.heal], ["critDmg", u.atk.critDamage], ["pushDmg", u.atk.pushDamage ?? 0],
    ["spellDmg", u.atk.spellPct, true], ["weaponDmg", u.atk.weaponPct, true], ["meleeDmg", u.atk.meleePct, true], ["rangedDmg", u.atk.rangedPct, true], ["finalDmg", u.atk.finalPct ?? 0, true],
    ["meleeRes", u.guard.melee, true], ["rangedRes", u.guard.ranged, true],
  ];
  const own = tidy(active);
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2 leading-tight">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={img} alt="" width={36} height={36} className="size-9 shrink-0 rounded-md object-contain" />
        <span className="min-w-0 flex-1"><b className="block truncate">{name}</b>{gear && <span className="block truncate text-xs text-muted-foreground">{gear}</span>}</span>
      </div>
      <div>
        <p className="flex items-baseline justify-between text-sm tabular-nums"><StatText k="vit"><b>{num(u.hp)}</b> / {num(u.max)} {t("poutchHp")} ({Math.ceil((u.hp / u.max) * 100)} %)</StatText>{u.shield > 0 && <StatText k="shield"><b>{num(u.shield)}</b> {t("koliShieldWord")}</StatText>}</p>
        <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-white/15" aria-hidden><div className={cn("h-full rounded-full", u.side ? "bg-danger" : u.seat ? "bg-[#22b8cf]" : "bg-info")} style={{ width: `${(u.hp / u.max) * 100}%` }} /></div>
      </div>
      {u.pain > 0 && <div className="rounded-lg border border-[#e08a7f]/50 bg-[#3d1a18]/70 px-2 py-1.5 text-xs"><b className="text-sm">{t("painLevel", { n: u.pain })}</b><PainSteps level={u.pain} className="my-1" />{t("painSay", { n: PAIN[u.pain] })}</div>}
      <p className="flex flex-wrap gap-x-3 gap-y-1 text-sm tabular-nums">
        <StatText k="ap"><b>{points.ap}</b> {t("stat.ap")}</StatText><StatText k="mp"><b>{points.mp}</b> {t("stat.mp")}</StatText><StatText k="range"><b>{u.range}</b> {t("stat.range")}</StatText><StatText k="crit"><b>{Math.max(0, Math.min(100, u.crit))}</b> {t("stat.crit")}</StatText>
        {room !== null && <StatText k="summons"><b>{room}</b> {t("koliSheetRoom", { n: room })}</StatText>}{sheet && <StatText k="init"><b>{num(sheet.init)}</b> {t("stat.init")}</StatText>}
      </p>
      {dofus.length > 0 && (
        <ul className="grid grid-cols-6 gap-1" aria-label={t("koliSheetDofus")}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {dofus.map((x, i) => <li key={i} className="min-w-0 rounded-lg border border-white/15 bg-white/5 p-1 text-center"><img src={x.img} alt="" width={36} height={36} className="mx-auto size-9 object-contain" /><span className="line-clamp-2 text-[11px] leading-tight text-muted-foreground">{x.name}</span></li>)}
        </ul>
      )}
      {u.mate && u.spells.length > 0 && (
        <ul className="flex flex-wrap gap-1.5" aria-label={t("poutchSpells")}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {u.spells.map((s) => <li key={s.id} className="flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 py-1 pr-2 pl-1 text-xs"><img src={s.img} alt="" width={24} height={24} className="size-6 rounded" />{s.name[lang === "en" ? 1 : 0]}<span className="flex items-center gap-0.5 text-muted-foreground tabular-nums"><StatIcon k="ap" className="size-3" />{s.ap}</span></li>)}
        </ul>
      )}
      {own.length > 0 && <ul className="flex flex-wrap gap-1" aria-label={t("poutchActive")}>{own.map((a, i) => <li key={i} className={cn("inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs", isBad(a) ? "border-danger/50 bg-danger/10" : "border-success/50 bg-success/10")}><StatIcon k={BONUS_ICON[a.stat] ?? a.stat} className="size-3.5" />{buffText({ ...a, value: Math.round(a.value) })}, {whenText(a)}</li>)}</ul>}
      <table className="w-full text-center text-xs tabular-nums">
        <thead><tr><td />{ELS.map((e) => <th key={e} scope="col" className="pb-0.5"><StatIcon k={EL_STAT[e]} className="mx-auto" /><span className="sr-only">{t(`poutchEl_${e}`)}</span></th>)}</tr></thead>
        <tbody>{rows.map(([label, of, unit]) => <tr key={label} className="border-t border-white/10"><th scope="row" className="py-1 pr-1 text-left font-normal text-muted-foreground">{label}</th>{ELS.map((e) => <td key={e} className={cn("whitespace-nowrap", of(e) ? "font-semibold" : "text-muted-foreground", of(e) < 0 && "text-[#ff9d8d]")}>{num(of(e))}{unit}</td>)}</tr>)}</tbody>
      </table>
      <ul className="grid grid-cols-2 gap-x-3 gap-y-1 text-xs tabular-nums">
        {[...always, ...some.filter(([, n]) => Math.round(n) !== 0)].map(([k, n, pct]) => <li key={k} className="flex min-w-0 items-center gap-1.5"><StatIcon k={k} className="size-3.5" /><span className="min-w-0 flex-1 leading-tight text-muted-foreground">{t(`stat.${k}` as "stat.ap")}</span><b>{num(n)}{pct ? " %" : ""}</b></li>)}
      </ul>
    </div>
  );
}
