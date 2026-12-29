"use client";

import { useMemo, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { SectionTitle } from "@/components/common/section-title";
import { cn } from "@/lib/utils";
import { fightStats, rate } from "../fights";
import type { ClassOpt } from "./ui";
import { useBuilds, useFights } from "./my-data";

/** The Dofus home, made of the player's own data: the latest fights with the win rate, and the latest builds. */
export function HomeLive({ classes, children }: { classes: ClassOpt[]; /** The pages to open. They come first as long as there is nothing of the player to show. */ children: ReactNode }) {
  const t = useTranslations("Dofus");
  const [fights, , fReady] = useFights();
  const [builds, , bReady] = useBuilds();
  const by = useMemo(() => new Map(classes.map((c) => [c.slug, c])), [classes]);
  const s = useMemo(() => fightStats(fights), [fights]);
  const Dot = ({ slug }: { slug: string }) => {
    const c = by.get(slug);
    return c ? (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={c.img} alt={c.name} title={c.name} width={28} height={28} loading="lazy" className="size-7 shrink-0 rounded bg-muted object-contain" />
    ) : (
      <span className="grid size-7 place-items-center rounded bg-muted text-xs">?</span>
    );
  };
  const empty = fReady && bReady && !fights.length && !builds.length;
  const mine = (
    <div className="grid gap-6 lg:grid-cols-2">
      <section className="space-y-3" aria-label={t("homeFights")}>
        <div className="flex items-end justify-between gap-3">
          <SectionTitle>{t("homeFights")}</SectionTitle>
          <Link href="/dofus/suivi" className="shrink-0 pb-1 text-sm font-medium text-info-text">{t("seeAll")}</Link>
        </div>
        {!fReady ? (
          <div className="h-48 animate-pulse rounded-xl bg-card" />
        ) : fights.length === 0 ? (
          <Link href="/dofus/suivi" className="block rounded-xl border border-dashed border-border p-5 text-sm text-muted-foreground hover:border-brand/60">{t("homeNoFights")}</Link>
        ) : (
          <div className="space-y-3 rounded-xl border border-border bg-card p-4">
            <div className="flex items-center gap-4">
              <p className="text-3xl font-bold whitespace-nowrap tabular-nums">{rate(s.total)} %</p>
              <p className="text-sm text-muted-foreground">{t("winsOf", { w: s.total.w, n: s.total.n })}</p>
              <div className="ml-auto flex gap-1" aria-label={t("form")}>
                {s.form.slice(0, 8).map((w, i) => (
                  <span key={i} className={cn("grid size-6 place-items-center rounded text-[11px] font-bold", w ? "bg-brand text-on-brand" : "bg-muted text-muted-foreground")}>{w ? "V" : "D"}</span>
                ))}
              </div>
            </div>
            <ul className="divide-y divide-border">
              {fights.slice(0, 4).map((f) => (
                <li key={f.id} className="flex items-center gap-2 py-2 text-sm">
                  <span className={cn("grid size-6 shrink-0 place-items-center rounded text-[11px] font-bold", f.win ? "bg-brand text-on-brand" : "bg-muted text-muted-foreground")}>{f.win ? "V" : "D"}</span>
                  <span className="font-medium">{f.mode}</span>
                  <Dot slug={f.mine} />
                  <span className="text-muted-foreground">{t("versus")}</span>
                  {f.opp.filter(Boolean).map((o, k) => <Dot key={k} slug={o} />)}
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>
      <section className="space-y-3" aria-label={t("homeBuilds")}>
        <div className="flex items-end justify-between gap-3">
          <SectionTitle>{t("homeBuilds")}</SectionTitle>
          <Link href="/dofus/builds" className="shrink-0 pb-1 text-sm font-medium text-info-text">{t("seeAll")}</Link>
        </div>
        {!bReady ? (
          <div className="h-48 animate-pulse rounded-xl bg-card" />
        ) : builds.length === 0 ? (
          <Link href="/dofus/la-forge" className="block rounded-xl border border-dashed border-border p-5 text-sm text-muted-foreground hover:border-brand/60">{t("homeNoBuilds")}</Link>
        ) : (
          <ul className="space-y-2">
            {builds.slice(0, 3).map((b) => {
              const c = by.get(b.cls);
              return (
                <li key={b.id}>
                  <Link href={`/dofus/la-forge?b=${b.id}`} className="flex items-center gap-3 rounded-xl border border-border bg-card p-3 hover:border-brand/60">
                    {c ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={c.img} alt="" width={44} height={44} loading="lazy" className="size-11 shrink-0 rounded-lg bg-muted object-contain" />
                    ) : (
                      <span className="size-11 shrink-0 rounded-lg border border-dashed border-border" aria-hidden />
                    )}
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold">{b.name || t("untitled")}</span>
                      <span className="block text-xs text-muted-foreground">{c ? `${c.name} · ` : ""}{t("lvl", { n: b.level })} · {t("itemsCount", { n: Object.keys(b.slots).length })}</span>
                    </span>
                    <span className="text-sm font-semibold text-info-text">{t("open")}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
  return empty ? <>{children}{mine}</> : <>{mine}{children}</>;
}
