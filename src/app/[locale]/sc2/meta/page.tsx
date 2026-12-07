import { Suspense } from "react";
import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { seoMetadata } from "@/core/site/seo";
import { num, pct, type Lang } from "@/i18n/format";
import { RaceMark, RACE_TEXT } from "@/games/sc2/components/marks";
import { Sc2Sources } from "@/games/sc2/components/sources";
import { getLadder } from "@/games/sc2/pulse/client";
import { raceShare, REGIONS, type LadderRow, type Race } from "@/games/sc2/pulse/model";

export async function generateMetadata() {
  const [t, locale] = await Promise.all([getTranslations("Sc2"), getLocale()]);
  return seoMetadata({ path: "/sc2/meta", locale, title: t("metaTitle"), description: t("metaHint") });
}

const BAR: Record<string, string> = { terran: "bg-info", protoss: "bg-mustard", zerg: "bg-pink" };

function Shares({ rows, t, lang }: { rows: LadderRow[]; t: Awaited<ReturnType<typeof getTranslations<"Sc2">>>; lang: Lang }) {
  return (
    <ul className="space-y-2.5">
      {raceShare(rows).map((s) => (
        <li key={s.race}>
          <div className="mb-1 flex items-center justify-between text-sm">
            <span className={`inline-flex items-center gap-1.5 ${RACE_TEXT[s.race]}`}>
              <RaceMark race={s.race} label="" className="size-5" /> {t(`races.${s.race}`)}
            </span>
            <span className="font-mono tabular-nums">{pct(s.pct, lang, 0)}</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-muted">
            <div className={`h-full rounded-full ${BAR[s.race] ?? "bg-muted-foreground"}`} style={{ width: `${s.pct}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

async function Body() {
  const [t, lang] = await Promise.all([getTranslations("Sc2"), getLocale() as Promise<Lang>]);
  const ladders = (await Promise.all(REGIONS.map((r) => getLadder(r)))).filter((l) => l !== null);
  if (ladders.length === 0) return <p className="text-sm text-muted-foreground">{t("unavailable")}</p>;
  const all = ladders.flatMap((l) => l.rows);
  const races: Race[] = ["terran", "protoss", "zerg"];
  const avg = races.map((race) => {
    const rows = all.filter((r) => r.race === race);
    return { race, n: rows.length, mean: rows.length ? rows.reduce((a, r) => a + r.rating, 0) / rows.length : 0, top: rows.slice().sort((a, b) => b.rating - a.rating)[0] };
  });
  return (
    <div className="space-y-10">
      <section className="space-y-3">
        <h2 className="text-2xl font-bold tracking-tight">{t("raceShare")}</h2>
        <div className="grid gap-6 rounded-xl border border-border bg-card p-5 md:grid-cols-4">
          <div>
            <p className="mb-3 text-xs font-semibold tracking-wide text-muted-foreground uppercase">{t("allRegions")}</p>
            <Shares rows={all} t={t} lang={lang} />
          </div>
          {ladders.map((l) => (
            <div key={l.region}>
              <p className="mb-3 text-xs font-semibold tracking-wide text-muted-foreground uppercase">{t(`regions.${l.region}`)}</p>
              <Shares rows={l.rows} t={t} lang={lang} />
            </div>
          ))}
        </div>
      </section>
      <section className="space-y-3">
        <h2 className="text-2xl font-bold tracking-tight">{t("bestOfRace")}</h2>
        <ul className="grid gap-3 sm:grid-cols-3">
          {avg.map((a) => (
            <li key={a.race} className="rounded-xl border border-border bg-card p-4">
              <div className="flex items-center gap-2">
                <RaceMark race={a.race} label={t(`races.${a.race}`)} />
                <span className="font-semibold">{t(`races.${a.race}`)}</span>
              </div>
              <p className="mt-3 font-mono text-3xl font-bold tabular-nums">{num(Math.round(a.mean), lang)}</p>
              <p className="text-xs text-muted-foreground">{t("meanMmr", { n: a.n })}</p>
              {a.top && (
                <Link href={`/sc2/joueurs/${a.top.id}`} className="mt-3 block truncate text-sm font-medium hover:text-brand-text">
                  {t("topPlayer")} · {a.top.pro?.nickname ?? a.top.name}
                </Link>
              )}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

export default async function Sc2Meta() {
  const t = await getTranslations("Sc2");
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-4xl font-semibold tracking-tight">{t("metaTitle")}</h1>
        <p className="mt-1 text-muted-foreground">{t("metaHint")}</p>
      </div>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-muted/60" />}>
        <Body />
      </Suspense>
      <Sc2Sources pulse />
    </div>
  );
}
