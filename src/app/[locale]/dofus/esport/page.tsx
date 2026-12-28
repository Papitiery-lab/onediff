import { connection } from "next/server";
import { getLocale, getTranslations } from "next-intl/server";
import { CalendarDays, Trophy, Users } from "lucide-react";
import { SectionTitle } from "@/components/common/section-title";
import { Link } from "@/i18n/navigation";
import { DofusSources } from "@/games/dofus/components/sources";
import { KtaCredit, KtaMeta } from "@/games/dofus/components/kta";
import { dateRange, KTA, ktaHref, podium, registration, status, type KtaTournament } from "@/games/dofus/kta";
import { dofusSeo } from "@/games/dofus/seo";

export async function generateMetadata() {
  const t = await getTranslations("Dofus");
  return dofusSeo("/dofus/esport", t("ktaTitle"), t("ktaIntro"));
}

export default async function DofusEsport() {
  const [t, lang] = await Promise.all([getTranslations("Dofus"), getLocale()]);
  // The status of a tournament follows the day: read at each visit.
  await connection();
  const now = new Date();
  const today = now.toISOString().slice(0, 10);
  const of = (s: string) => KTA.tournaments.filter((x) => status(x, today) === s);
  const coming = [...of("live"), ...of("next").sort((a, b) => a.from.localeCompare(b.from))];
  const over = of("over").filter((x) => x.stages.length).sort((a, b) => b.to.localeCompare(a.to));
  // The game changes with its patches: only the last six months say something about today.
  const since = new Date(now.getTime() - 183 * 864e5).toISOString().slice(0, 10);
  const recent = over.filter((x) => x.to >= since);
  const when = (x: KtaTournament) => <span className="flex items-center gap-1.5"><CalendarDays className="size-4 shrink-0" aria-hidden />{dateRange(x.from, x.to, lang)}</span>;
  const count = (x: KtaTournament) => x.teams.length > 0 && <span className="flex items-center gap-1.5"><Users className="size-4 shrink-0" aria-hidden />{t("ktaTeams", { n: x.teams.length })}</span>;
  return (
    <div className="space-y-10">
      <header className="space-y-3">
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{t("ktaTitle")}</h1>
        <p className="max-w-3xl leading-relaxed text-muted-foreground">{t("ktaIntro")}</p>
      </header>
      {coming.length > 0 && (
        <section className="space-y-3">
          <SectionTitle>{t("ktaComing")}</SectionTitle>
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {coming.map((x) => {
              const reg = registration(x);
              return (
                <li key={x.id}>
                  <Link href={ktaHref(x)} className="flex h-full flex-col items-stretch! gap-2 rounded-xl border border-border bg-gradient-to-b from-muted/60 to-card p-4 hover:border-info/60">
                    <h3 className="leading-snug font-bold">{x.name}</h3>
                    <div className="mt-auto space-y-1 text-sm text-muted-foreground">
                      {when(x)}
                      {count(x)}
                      {reg && <p>{t("ktaRegister", { dates: lang === "en" ? reg.replace("du ", "").replace(" au ", " to ") : reg })}</p>}
                    </div>
                    {status(x, today) === "live" && <span className="self-start rounded-full border border-info/50 px-2 py-0.5 text-xs font-semibold text-info-text">{t("ktaLive")}</span>}
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}
      {recent.length > 0 && <KtaMeta list={recent} hint={t("ktaClassesHint", { n: recent.length })} />}
      <section className="space-y-3">
        <SectionTitle>{t("ktaResults")}</SectionTitle>
        <ul className="grid gap-3 md:grid-cols-2">
          {over.map((x) => (
            <li key={x.id}>
              <Link href={ktaHref(x)} className="flex h-full flex-col items-stretch! gap-3 rounded-xl border border-border bg-card p-4 hover:border-info/60">
                <h3 className="text-lg leading-snug font-bold">{x.name}</h3>
                <ol className="space-y-1">
                  {!podium(x)[0]?.rank && <li className="text-sm font-semibold text-muted-foreground">{t("ktaQualified")}</li>}
                  {podium(x).map((p, i) => (
                    <li key={i} className="flex items-center gap-2 text-sm">
                      {i || !p.rank ? <span className="w-5 text-center text-muted-foreground tabular-nums">{p.rank || "•"}</span> : <Trophy className="size-5 text-brand-text" aria-label="1" />}
                      <span className={i || !p.rank ? "" : "font-bold"}>{p.team?.name}</span>
                    </li>
                  ))}
                </ol>
                <div className="mt-auto flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">{when(x)}{count(x)}</div>
              </Link>
            </li>
          ))}
        </ul>
      </section>
      <KtaCredit />
      <DofusSources />
    </div>
  );
}
