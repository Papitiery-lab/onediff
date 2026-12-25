import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { getDb, hasDatabase } from "@/core/db";
import { CivSlugFlag } from "@/games/aoe4/components/civ-flag";
import { draftMaps } from "@/games/aoe4/draft/pools";
import { profileSeries, type ProfileSeries } from "@/games/aoe4/draft/store";
import { tourneysOf } from "@/games/aoe4/tourney/store";
import { cn } from "@/lib/utils";

/**
 * Tournament results on an AoE IV profile (Martin, 22/12): only series played with the 1DIFF draft, finished, on the profile
 * the player chose for them. Named tournaments first, then friendly series. Nothing at all when there is none.
 */
export async function DraftSeriesSection({ id, summary = false }: { id: number; /** On the profile: the count, the 3 latest series and a link to the Tournaments page. */ summary?: boolean }) {
  const db = hasDatabase() ? await getDb() : null;
  const [series, tourneys] = db ? await Promise.all([profileSeries(db, id).catch(() => []), summary ? tourneysOf(db, { profile: id }).catch(() => []) : []]) : [[], []];
  if (!series.length && !tourneys.length) return null;
  const lang = (await getLocale()) === "en" ? "en" : "fr";
  const t = await getTranslations("Aoe4Draft");
  const mapName = Object.fromEntries(draftMaps(lang, true).map((m) => [m.slug, m.name]));
  const named = series.filter((s) => s.tournament);
  const friendly = series.filter((s) => !s.tournament);
  const date = (iso: string) => new Date(iso).toLocaleDateString(lang === "en" ? "en-GB" : "fr-FR", { day: "numeric", month: "short", year: "numeric", timeZone: "Europe/Paris" });

  const Row = ({ s }: { s: ProfileSeries }) => (
    <li className="space-y-2.5 py-3">
      {/* Result and score, then who and when on their own lines: nothing is squeezed between two columns on a phone. */}
      <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 gap-y-0.5">
        <span className="row-span-2 flex flex-col items-center gap-1">
          <span className="text-2xl leading-none font-bold tabular-nums">{s.score[0]}-{s.score[1]}</span>
          <span className={cn("rounded-md px-2 py-0.5 text-xs font-semibold", s.won ? "bg-success/15 text-success" : "bg-danger/12 text-danger")}>{s.won ? t("win") : t("loss")}</span>
        </span>
        <span className="min-w-0 text-sm font-semibold break-words">
          {s.tournament ? <>{s.tournament} · </> : null}
          {s.opponent.profile ? (
            <Link href={`/aoe4/joueurs/${s.opponent.profile}`} className="hover:underline">{t("vs", { name: s.opponent.name })}</Link>
          ) : (
            t("vs", { name: s.opponent.name })
          )}
        </span>
        <span className="text-xs text-muted-foreground tabular-nums">{s.teamSize > 1 ? `${s.teamSize}v${s.teamSize} · ` : ""}BO{s.format} · {date(s.finishedAt)}</span>
      </div>
      <ul className="grid grid-cols-1 gap-1.5 min-[480px]:grid-cols-2 sm:grid-cols-3 lg:grid-cols-4">
        {s.games.map((g, i) => (
          <li key={i} className={cn("flex min-w-0 items-center gap-1 rounded-md border px-1.5 py-1 text-xs", g.won ? "border-success/50 bg-success/5" : "border-border")} title={mapName[g.map] ?? g.map}>
            {g.civs.map((c, j) => <CivSlugFlag key={j} civ={c} lang={lang} />)}
            <span className="text-muted-foreground">vs</span>
            {g.vsCivs.map((c, j) => <CivSlugFlag key={j} civ={c} lang={lang} />)}
            <span className="min-w-0 flex-1 truncate pl-0.5 text-muted-foreground">{mapName[g.map] ?? g.map}</span>
          </li>
        ))}
      </ul>
    </li>
  );

  if (summary) {
    const tm = await getTranslations("Aoe4MyTourneys");
    return (
      <section className="space-y-2 rounded-xl border border-border bg-card p-4 sm:p-5" aria-labelledby="draft-series">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <h2 id="draft-series" className="text-lg font-semibold">{t("blockTitle")}</h2>
          <Link href={`/aoe4/joueurs/${id}/tournois`} className="text-sm font-semibold text-info-text underline underline-offset-4">{tm("seeAll")}</Link>
        </div>
        <p className="text-xs text-muted-foreground">{tm("summary", { n: tourneys.length, s: series.length })}</p>
        {series.length ? <ul className="divide-y divide-border">{series.slice(0, 3).map((x) => <Row key={x.id} s={x} />)}</ul> : null}
      </section>
    );
  }

  return (
    <section className="space-y-2 rounded-xl border border-border bg-card p-4 sm:p-5" aria-labelledby="draft-series">
      <h2 id="draft-series" className="text-lg font-semibold">{t("blockTitle")}</h2>
      <p className="text-xs text-muted-foreground">{t("blockLead")}</p>
      {named.length ? <ul className="divide-y divide-border">{named.map((s) => <Row key={s.id} s={s} />)}</ul> : null}
      {friendly.length ? (
        <>
          <h3 className="pt-2 text-sm font-semibold">{t("friendly")}</h3>
          <ul className="divide-y divide-border">{friendly.map((s) => <Row key={s.id} s={s} />)}</ul>
        </>
      ) : null}
    </section>
  );
}
