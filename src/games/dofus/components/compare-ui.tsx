"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { ArrowLeftRight, Check, Minus } from "lucide-react";
import { cn } from "@/lib/utils";
import { Link } from "@/i18n/navigation";
import { SectionTitle } from "@/components/common/section-title";
import { className as classLabel, itemName } from "../catalog-lite";
import { exoOn, gearRows, statRows, type Worn } from "../compare";
import { buildName } from "../gallery";
import { dracoKind } from "../mage";
import { EXO_KEYS, PERCENT_KEYS, computeBuild, itemIcon, type Build, type Item, type Roll } from "../model";
import { survivability } from "../solver";
import { VIDEO_GEARS } from "../video-builds";
import { CompareSpells } from "./compare-spells-ui";
import { DracoGem } from "./forge-options";
import { useMageNames } from "./mage-names";
import { GIVEN, OFFICIAL } from "./fight-builds";
import { useBuilds } from "./my-data";
import { StatIcon } from "./stat-icon";
import { SegmentedButtons } from "./ui";
import { useCatalog } from "./use-catalog";

type Lang = "fr" | "en";

/** Two builds face to face: the choice on top, then every stat, the exotic magecraft and the items. Both are counted with the same rolls. */
export function CompareBuilds() {
  const t = useTranslations("Dofus");
  const lang = useLocale() as Lang;
  const { dracoName, forgedName, runeName } = useMageNames();
  const cat = useCatalog();
  const [saved, , ready] = useBuilds();
  const [ids, setIds] = useState<[string, string]>(["", ""]);
  const [roll, setRoll] = useState<Roll>("max");
  const [only, setOnly] = useState(true);
  // The address already read. The page stays alive when the player moves to another one: coming back with a new address must open the new build.
  const started = useRef<string | null>(null);

  // The address names the builds; a missing one is the next saved build, then one of 1DIFF's for the same class.
  useEffect(() => {
    if (started.current === window.location.search || !ready) return;
    const p = new URLSearchParams(window.location.search);
    const all: { id: string; cls: string }[] = [...saved, ...GIVEN];
    const known = (id: string | null) => all.find((x) => x.id === id);
    // A build saved on another device arrives a moment later, with the account's list: this runs again then.
    started.current = ["a", "b"].every((k) => !p.get(k) || known(p.get(k))) ? window.location.search : null;
    const a = known(p.get("a")) ?? all[0];
    const other = saved.filter((x) => x.id !== a.id);
    const b = known(p.get("b")) ?? other.find((x) => x.cls === a.cls) ?? other[0] ?? GIVEN.find((x) => x.cls === a.cls && x.id !== a.id) ?? GIVEN.find((x) => x.id !== a.id) ?? a;
    setIds([a.id, b.id]);
  }, [ready, saved]);

  const choose = (next: [string, string]) => {
    setIds(next);
    window.history.replaceState(null, "", `${window.location.pathname}?a=${encodeURIComponent(next[0])}&b=${encodeURIComponent(next[1])}`);
    started.current = window.location.search;
  };
  const data = useMemo(() => {
    if (!cat || !ids[0]) return null;
    const get = (id: string): Build | undefined => {
      const x = saved.find((s) => s.id === id) ?? GIVEN.find((s) => s.id === id);
      return x && ({ note: "", ...x, roll, passives: undefined } as Build);
    };
    const pair = [get(ids[0]), get(ids[1])];
    if (!pair[0] || !pair[1]) return null;
    const [a, b] = pair as [Build, Build];
    const calc = (x: Build) => computeBuild(x, cat.itemById, cat.setById, cat.classBySlug.get(x.cls));
    const [ca, cb] = [calc(a), calc(b)];
    return { a, b, ca, cb, stats: statRows(ca.stats, cb.stats), gear: gearRows(a, b, cat.itemById), exo: [exoOn(a, cat.itemById), exoOn(b, cat.itemById)] as const };
  }, [cat, ids, roll, saved]);

  if (!data || !cat) return <p className="animate-pulse text-muted-foreground">{t("loading")}</p>;
  const { a, b, ca, cb } = data;
  const label = (k: string) => t(`stat.${k}` as "stat.ap");
  const head = (x: Build, side: 0 | 1) => {
    const cls = cat.classBySlug.get(x.cls);
    const mine = saved.some((s) => s.id === x.id);
    return (
      <div className="min-w-0 space-y-2 rounded-xl border border-border bg-card p-3">
        <div className="flex items-center gap-2">
          {cls && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={cls.img} alt="" width={32} height={32} className="size-8 shrink-0 object-contain" />
          )}
          <p className="min-w-0 text-xs leading-tight text-muted-foreground">{cls ? classLabel(cls, lang) : t("anyClass")}<br />{t("lvl", { n: x.level })}</p>
        </div>
        <select value={x.id} aria-label={t(side ? "cmpSecond" : "cmpFirst")} onChange={(e) => choose(side ? [ids[0], e.target.value] : [e.target.value, ids[1]])} className="h-11 w-full rounded-lg border border-border bg-background px-2 text-sm font-semibold">
          {saved.length > 0 && <optgroup label={t("myBuilds")}>{saved.map((s) => <option key={s.id} value={s.id}>{s.name || t("untitled")}</option>)}</optgroup>}
          <optgroup label={t("gearVideos")}>{VIDEO_GEARS.map((s) => <option key={s.id} value={s.id}>{classLabel(cat.classBySlug.get(s.cls)!, lang)}, {buildName(s, lang)}</option>)}</optgroup>
          <optgroup label={t("cmpOurs")}>{OFFICIAL.map((s) => <option key={s.id} value={s.id}>{buildName(s, lang)}</option>)}</optgroup>
        </select>
        {mine && <Link href={`/dofus/la-forge?b=${x.id}`} className="inline-flex min-h-8 items-center text-sm underline underline-offset-2">{t("poutchBackToBuild")}</Link>}
      </div>
    );
  };
  const gap = (n: number, key: string) => `${n > 0 ? "+" : "−"}${Math.abs(n)}${PERCENT_KEYS.has(key) ? " %" : ""}`;
  const line = (key: string, va: number, vb: number) => {
    const unit = PERCENT_KEYS.has(key) ? " %" : "";
    const cell = (v: number, other: number, right: boolean) => (
      <td className={cn("w-[27%] py-2 tabular-nums", right ? "text-right" : "text-left", v > other ? "font-bold" : v < other ? "text-muted-foreground" : "")}>
        <span className={cn("inline-flex flex-wrap items-baseline gap-x-1.5", right && "flex-row-reverse")}>
          {v}{unit}
          {v > other && <span className="text-xs font-semibold text-success">{gap(v - other, key)}</span>}
        </span>
      </td>
    );
    return (
      <tr key={key} className="border-t border-border first:border-t-0">
        {cell(va, vb, false)}
        <th scope="row" className="px-1 py-2 text-center text-sm font-normal"><span className="inline-flex items-center justify-center gap-1.5 leading-tight"><StatIcon k={key} />{label(key)}</span></th>
        {cell(vb, va, true)}
      </tr>
    );
  };
  const groups = data.stats.map((g) => ({ ...g, rows: g.rows.filter((r) => !only || r.a !== r.b) })).filter((g) => g.rows.length > 0);
  const surv = [survivability(ca.stats), survivability(cb.stats)];
  const piece = (w: Worn | undefined, right: boolean) => (
    <div className={cn("flex min-w-0 flex-col items-center gap-1 text-center sm:flex-row sm:gap-2.5", right ? "sm:flex-row-reverse sm:text-right" : "sm:text-left")}>
      {w ? (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={itemIcon(w.item.ic)} alt="" width={44} height={44} loading="lazy" className="size-11 shrink-0 object-contain" />
          <span className="min-w-0 text-xs leading-tight sm:text-sm">
            <Link href={`/dofus/encyclopedie/objets/${w.item.i}`} className="underline-offset-2 hover:underline">{itemName(w.item, lang)}</Link>
            {w.exo && <span className="mt-0.5 flex items-center justify-center gap-1 font-semibold sm:justify-start">+1 <StatIcon k={w.exo} />{label(w.exo)}</span>}
            {w.rune && <span className="mt-0.5 block font-semibold">{runeName(w.item, w.rune)}</span>}
            {w.draco && <span className="mt-0.5 flex items-center justify-center gap-1 font-semibold sm:justify-start"><DracoGem kind={dracoKind(w.draco)} />{dracoName(w.draco)}</span>}
            {w.hand && <span className="mt-0.5 block font-semibold">{t("gearHand", { n: w.hand.length })}</span>}
            {w.forged && <span className="mt-0.5 flex items-center justify-center gap-1 font-semibold sm:justify-start"><StatIcon k={w.forged.to} />{forgedName(w.forged)}</span>}
          </span>
        </>
      ) : <span className="text-xs text-muted-foreground">{t("empty")}</span>}
    </div>
  );
  const exoCell = (it: Item | null, right: boolean) => (
    <td className={cn("py-2 text-sm leading-tight", right ? "text-right" : "text-left", !it && "text-muted-foreground")}>{it ? itemName(it, lang) : t("cmpNoExo")}</td>
  );
  const shownGear = data.gear.filter((r) => !only || !r.same);
  const same = data.gear.filter((r) => r.same).length;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="relative grid grid-cols-2 gap-3">
        {head(a, 0)}
        {head(b, 1)}
        <button type="button" onClick={() => choose([ids[1], ids[0]])} aria-label={t("cmpSwap")} title={t("cmpSwap")} className="absolute top-2 left-1/2 grid size-11 -translate-x-1/2 place-items-center rounded-full border border-border bg-background hover:border-brand">
          <ArrowLeftRight className="size-4" aria-hidden />
        </button>
      </div>
      <div className="space-y-2">
        <SegmentedButtons label={t("roll")} value={roll} onChange={setRoll} items={(["max", "avg", "min"] as Roll[]).map((r) => ({ id: r, label: t(`rolls.${r}` as "rolls.max") }))} />
        <label className="flex min-h-10 items-center gap-2 text-sm"><input type="checkbox" checked={only} onChange={(e) => setOnly(e.target.checked)} className="size-4" /> {t("cmpOnly")}</label>
      </div>
      {(ca.warnings.length > 0 || cb.warnings.length > 0) && (
        <ul className="space-y-1 rounded-lg border border-danger/50 bg-danger/10 p-3 text-sm">
          {([[a, ca], [b, cb]] as const).flatMap(([x, c], i) => c.warnings.map((w) => <li key={`${i}${w}`}><b>{x.name || t("untitled")}</b> : {t(`warn.${w}` as "warn.level")}</li>))}
        </ul>
      )}

      <CompareSpells a={a} b={b} names={[a.name || t("untitled"), b.name || t("untitled")]} cat={cat} />

      <section className="space-y-3">
        <SectionTitle>{t("cmpStats")}</SectionTitle>
        <p className="text-sm text-muted-foreground">{t("cmpNoPassive")}</p>
        {groups.length === 0 && surv[0] === surv[1] ? <p className="text-sm text-muted-foreground">{t("cmpSameStats")}</p> : (
          <div className="space-y-4 rounded-xl border border-border bg-card px-3 py-2">
            {groups.map((g) => (
              <table key={g.id} className="w-full text-sm">
                <caption className="pt-1 pb-1 text-center text-xs text-muted-foreground">{t(`groups.${g.id}`)}</caption>
                <tbody>
                  {g.rows.map((r) => line(r.key, r.a, r.b))}
                  {g.id === "main" && (!only || surv[0] !== surv[1]) && line("surv", surv[0], surv[1])}
                </tbody>
              </table>
            ))}
          </div>
        )}
      </section>

      <section className="space-y-3">
        <SectionTitle>{t("cmpExo")}</SectionTitle>
        <div className="rounded-xl border border-border bg-card px-3 py-1">
          <table className="w-full table-fixed">
            <tbody>
              {EXO_KEYS.map((k) => (
                <tr key={k} className="border-t border-border first:border-t-0">
                  {exoCell(data.exo[0][k], false)}
                  <th scope="row" className="w-28 px-1 py-2 text-center text-sm font-normal whitespace-nowrap"><span className="inline-flex items-center gap-1.5">+1 <StatIcon k={k} />{label(k)}</span></th>
                  {exoCell(data.exo[1][k], true)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="space-y-3">
        <SectionTitle>{t("equipment")}</SectionTitle>
        <p className="text-sm text-muted-foreground">{t("cmpSameItems", { n: same })}</p>
        {shownGear.length > 0 && (
          <ul className="rounded-xl border border-border bg-card px-3">
            {shownGear.map((r) => (
              <li key={r.slot} className="grid grid-cols-[minmax(0,1fr)_5rem_minmax(0,1fr)] items-center gap-2 border-t border-border py-3 first:border-t-0">
                {piece(r.a, false)}
                <span className="flex flex-col items-center gap-1 text-center text-xs text-muted-foreground">
                  {r.same ? <Check className="size-4 text-success" aria-label={t("cmpSame")} /> : <Minus className="size-4" aria-hidden />}
                  {r.slot === "pet" ? t("petOrMount") : /^d\d$/.test(r.slot) ? t("relics") : r.slot.startsWith("ring") ? t("slotKinds.ring") : t(`slots.${r.slot}` as "slots.amulet")}
                </span>
                {piece(r.b, true)}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
