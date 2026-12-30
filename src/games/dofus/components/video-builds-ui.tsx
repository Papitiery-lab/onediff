"use client";

import { useMemo } from "react";
import { useSearchParams } from "next/navigation";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { Link, useRouter } from "@/i18n/navigation";
import { ScrollRow } from "@/components/common/scroll-row";
import { cn } from "@/lib/utils";
import { className, type Catalog } from "../catalog-lite";
import { encodeBuild, itemIcon, PERCENT_KEYS, type SlotId } from "../model";
import { toBuild, type VideoBuild } from "../video-builds";
import { HOLDABLE, ItemTips, useItemTip } from "./item-tip";
import { newId, sendTrial, TRIAL } from "./my-data";
import { EL_COLOR, EL_STAT, StatIcon } from "./stat-icon";
import { useCatalog } from "./use-catalog";

type Piece = { slot: SlotId; id: number; name: string; ic: number };
export type VideoCard = { build: VideoBuild; ok: boolean; pieces: Piece[]; swaps: { without: string; take: { id: number; name: string }[] }[] };
export type VideoClass = { slug: string; name: string; img: string; n: number };

const colorOf = (el: string) => EL_COLOR[(Object.keys(EL_STAT) as (keyof typeof EL_STAT)[]).find((k) => EL_STAT[k] === el) ?? "neutral"];

function PieceLine({ p, note }: { p: Piece; note: string }) {
  const tip = useItemTip();
  const text = (
    <>
      {p.id ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={itemIcon(p.ic)} alt="" width={36} height={36} loading="lazy" className="size-9 shrink-0 object-contain" />
      ) : <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-lg border border-dashed border-border font-bold text-muted-foreground">?</span>}
      <span className="min-w-0 leading-tight">{p.name}{note && <span className="block text-[13px] text-muted-foreground">{note}</span>}</span>
    </>
  );
  const box = "flex min-h-12 w-full items-center gap-2.5 py-1 text-left text-[15px]";
  return (
    <li data-motion="1" className="border-t border-border">
      {p.id && tip ? <button type="button" {...tip.bind(p.id, p.slot)} onClick={(e) => tip.open(e.currentTarget, p.id)} className={cn(box, HOLDABLE, "hover:text-info-text")}>{text}</button> : <div className={box}>{text}</div>}
    </li>
  );
}

function Card({ card, alone, cat }: { card: VideoCard; alone: boolean; cat: Catalog | null }) {
  const t = useTranslations("Dofus");
  const lang = useLocale() === "en" ? "en" : "fr";
  const say = lang === "en" ? 1 : 0;
  const format = useFormatter();
  const router = useRouter();
  const v = card.build;
  const build = useMemo(() => (cat ? toBuild(v, className(cat.classBySlug.get(v.cls)!, lang), v.id, lang) : null), [cat, v, lang]);
  const note = (s: SlotId) => {
    const draco = v.draco?.[s]?.split(">")[1];
    return [v.guess?.includes(s) && t("videoGuess"), v.exo?.[s] && t("videoExo", { stat: t(`stat.${v.exo[s]}` as "stat.ap") }), draco && t("videoDraco", { stat: t(`stat.${draco}` as "stat.ap") })].filter(Boolean).join(", ");
  };
  const list = <ul className={cn("grid grid-cols-1 gap-x-3 sm:gap-x-4 min-[360px]:grid-cols-2", alone && "lg:grid-cols-4")}>{card.pieces.map((p) => <PieceLine key={p.slot} p={p} note={p.id ? note(p.slot) : ""} />)}</ul>;
  const said = Object.entries(v.said);
  return (
    <article data-motion="1" className={cn("min-w-0 space-y-3 rounded-2xl border border-border bg-card p-4 sm:p-5", alone && "lg:col-span-2")}>
      <div>
        <p className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          <span className={cn("rounded-full px-2.5 py-0.5 font-bold", card.ok ? "bg-success/15 text-success" : "bg-mustard/25 text-foreground")}>{card.ok ? t("videoOk") : t("videoCheck")}</span>
          {v.team === 1 && <span className="rounded-full border border-border px-2.5 py-0.5 font-semibold">3v3</span>}
          <span className="ml-auto">{v.level < 200 ? t("lvl", { n: v.level }) : t("videoCount", { n: Object.keys(v.slots).length })}</span>
        </p>
        <h2 className="mt-2 flex items-center gap-2.5 text-xl leading-tight font-bold"><span className="size-3.5 shrink-0 rounded" style={{ background: colorOf(v.el) }} aria-hidden />{v.t[say]}</h2>
        <p className="mt-1">{v.d[say]}</p>
        <p className="mt-1 text-[15px] text-muted-foreground">
          {t.rich("videoSeen", { who: v.by, date: format.dateTime(new Date(`${v.at}T12:00:00Z`), { dateStyle: "long" }), b: (c) => <b className="text-foreground">{c}</b> })}{" "}
          <a href={`https://www.youtube.com/watch?v=${v.yt}`} target="_blank" rel="noopener noreferrer" className="font-semibold whitespace-nowrap text-info-text underline underline-offset-2">{t("videoWatch")}</a>
        </p>
        {!card.ok && <p className="mt-1 text-sm text-muted-foreground">{t("videoCheckWhy")}</p>}
      </div>
      {said.length > 0 && (
        <div>
          <ul className="flex flex-wrap gap-1.5">
            {said.map(([k, n]) => <li key={k} data-motion="1" className="inline-flex items-center gap-1.5 rounded-lg border border-border px-2.5 py-1 font-bold tabular-nums"><StatIcon k={k === "hp" ? "vit" : k} />{format.number(n)}{PERCENT_KEYS.has(k) && " %"} <span className="font-normal">{k === "hp" ? t("videoHp") : t(`stat.${k}` as "stat.ap").replace(/^% /, "")}</span></li>)}
          </ul>
          <p className="mt-1.5 text-[13px] text-muted-foreground">{t("videoSaid")}</p>
        </div>
      )}
      {cat && build ? <ItemTips cat={cat} build={build}>{list}</ItemTips> : list}
      {card.swaps.length > 0 && (
        <div className="rounded-xl border border-info/30 bg-info/5 px-3.5 py-2.5 text-[15px]">
          <h3 className="font-bold">{t("videoSwap")}</h3>
          <ul className="mt-1 list-disc space-y-0.5 pl-5">{card.swaps.map((s) => <li key={s.without}>{t.rich("videoSwapLine", { item: s.without, other: s.take.map((x) => x.name).join(", "), b: (c) => <b>{c}</b> })}</li>)}</ul>
        </div>
      )}
      <div>
        <h3 className="font-bold">{t("videoTips")}</h3>
        <ul className="mt-1 list-disc space-y-1 pl-5">{v.tips.map((x) => <li key={x[0]}>{x[say]}</li>)}</ul>
      </div>
      <div className="grid gap-2 min-[360px]:grid-cols-[1.5fr_1fr]">
        <Link href={build ? `/dofus/la-forge?partage=${encodeBuild(build)}` : `/dofus/la-forge?classe=${v.cls}`} prefetch={false} className="btn-press inline-flex min-h-12 items-center justify-center bg-brand px-4 text-center font-bold text-on-brand">{t("videoForge")}</Link>
        <button type="button" disabled={!build} onClick={() => { if (build && sendTrial({ ...build, id: newId() })) router.push(`/dofus/poutch?b=${TRIAL}`); }} className="min-h-12 rounded-xl border border-border px-3 font-semibold hover:border-info/60 disabled:opacity-60">{t("poutchTest")}</button>
      </div>
    </article>
  );
}

/** Full gears seen in videos, one class at a time: the address keeps the class (?classe=iop). */
export function VideoBuildsUi({ cards, classes }: { cards: VideoCard[]; classes: VideoClass[] }) {
  const t = useTranslations("Dofus");
  const cat = useCatalog();
  const asked = useSearchParams().get("classe") ?? "";
  const known = classes.find((c) => c.slug === asked);
  const cls = known?.slug ?? cards[0].build.cls;
  const shown = cards.filter((c) => c.build.cls === cls);
  const name = classes.find((c) => c.slug === cls)?.name ?? "";
  return (
    <div className="space-y-5">
      <ScrollRow aria-label={t("videoClasses")} className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
        {classes.filter((c) => c.n > 0 || c.slug === cls).map((c) => (
          <Link key={c.slug} href={`/dofus/builds-videos?classe=${c.slug}`} replace scroll={false} prefetch={false} aria-current={c.slug === cls ? "page" : undefined} className={cn("inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border py-1 pr-3.5 pl-1.5 text-[15px] whitespace-nowrap", c.slug === cls ? "border-info bg-info/15 font-bold text-info-text" : "border-border bg-card hover:border-info/60")}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={c.img} alt="" width={32} height={32} loading="lazy" className="size-8 object-contain" />
            {c.name} <span className="font-normal text-muted-foreground tabular-nums">{c.n}</span>
          </Link>
        ))}
      </ScrollRow>
      {shown.length > 0 ? (
        <div className="grid items-start gap-4 lg:grid-cols-2">{shown.map((c) => <Card key={c.build.id} card={c} alone={shown.length === 1} cat={cat} />)}</div>
      ) : (
        <div className="space-y-3 rounded-2xl border border-border bg-card p-5">
          <p>{t("videoNone", { name })}</p>
          <Link href={`/dofus/la-forge?classe=${cls}`} className="btn-press inline-flex min-h-12 items-center bg-brand px-5 font-bold text-on-brand">{t("startBuilder")}</Link>
        </div>
      )}
      <p className="text-sm text-muted-foreground">{t("videoPoints")}</p>
    </div>
  );
}
