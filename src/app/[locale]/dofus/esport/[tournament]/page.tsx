import { getLocale, getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { CalendarDays, Check, ExternalLink, Users } from "lucide-react";
import { SectionTitle } from "@/components/common/section-title";
import { ShowMore } from "@/components/common/show-more";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { DofusSources } from "@/games/dofus/components/sources";
import { ClassIcons, KtaCredit, KtaMeta } from "@/games/dofus/components/kta";
import { dateRange, inOrder, KTA, ktaHref, ktaUrl, registration, type KtaGame, type KtaMatch } from "@/games/dofus/kta";
import { dofusSeo } from "@/games/dofus/seo";

type Props = PageProps<"/[locale]/dofus/esport/[tournament]">;
/** The rounds of a final stage, as the source shortens them. */
const ROUNDS = ["F", "SF", "QF", "RO16", "RO32", "D1", "D2"] as const;
const find = (slug: string) => KTA.tournaments.find((x) => x.id === parseInt(slug, 10));

export async function generateMetadata({ params }: Props) {
  const [{ tournament }, t] = await Promise.all([params, getTranslations("Dofus")]);
  const x = find(tournament);
  return dofusSeo(`/dofus/esport/${tournament}`, x?.name ?? t("ktaTitle"), t("ktaOneSeo", { name: x?.name ?? "" }));
}

export default async function KtaTournamentPage({ params, searchParams }: Props) {
  const [{ tournament }, q, t, l] = await Promise.all([params, searchParams, getTranslations("Dofus"), getLocale()]);
  const x = find(tournament);
  if (!x) notFound();
  const lang = l === "en" ? "en" : "fr";
  const team = new Map(x.teams.map((k) => [k.id, k]));
  // The last stage first: that is where the winner is.
  const stage = x.stages.find((s) => String(s.id) === q.phase) ?? x.stages.at(-1);
  const rounds = stage ? [...new Set(stage.matches.map((m) => m.round))] : [];
  const round = rounds.includes(String(q.ronde)) ? String(q.ronde) : rounds[0];
  const matches = stage?.matches.filter((m) => m.round === round) ?? [];
  const stageName = (n: string) => (lang === "en" ? ({ "Rondes suisses": "Swiss rounds", "Arbre final": "Final bracket", Ligue: "League" }[n] ?? n) : n);
  const chip = (href: string, label: string, on: boolean) => (
    <Link key={href} href={href} scroll={false} aria-current={on ? "true" : undefined} className={cn("inline-flex min-h-11 shrink-0 items-center rounded-lg border px-3 text-sm font-semibold", on ? "border-info bg-info/15 text-info-text" : "border-border hover:border-info/50")}>{label}</Link>
  );
  const base = ktaHref(x);
  const reg = registration(x);
  const side = (m: KtaMatch, g: KtaGame | undefined, first: boolean) => {
    const won = first ? m.sa > m.sb : m.sb > m.sa;
    const k = team.get(first ? m.a : m.b);
    return (
      <div className="flex min-h-10 items-center gap-2">
        <span className={cn("w-5 shrink-0 text-center font-bold tabular-nums", won ? "text-info-text" : "text-muted-foreground")}>{first ? m.sa : m.sb}</span>
        <span title={k?.players.join(", ")} className={cn("min-w-0 flex-1 text-sm break-words", won && "font-bold")}>{k?.name}</span>
        {g && <ClassIcons classes={first ? g.a : g.b} lang={lang} />}
      </div>
    );
  };
  const card = (m: KtaMatch, i: number) => (
              <div key={i} className="rounded-xl border border-border bg-card px-3 py-2">
                {m.games.length > 1 ? (
                  <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 py-2 text-sm">
                    <span title={team.get(m.a)?.players.join(", ")} className={cn("min-w-0 break-words", m.sa > m.sb && "font-bold")}>{team.get(m.a)?.name}</span>
                    <span className="text-base font-bold tabular-nums">{m.sa} - {m.sb}</span>
                    <span title={team.get(m.b)?.players.join(", ")} className={cn("min-w-0 text-right break-words", m.sb > m.sa && "font-bold")}>{team.get(m.b)?.name}</span>
                  </div>
                ) : (
                  <>
                    {side(m, m.games[0], true)}
                    {side(m, m.games[0], false)}
                  </>
                )}
                {m.games.length > 1 && m.games.map((g, n) => (
                  <div key={n} className="flex items-center justify-between gap-2 border-t border-border/60 py-1">
                    <ClassIcons classes={g.a} lang={lang} className={g.w === 2 ? "opacity-45" : ""} />
                    <span className="flex items-center gap-1 text-xs text-muted-foreground">
                      <Check className={cn("size-4 text-info-text", g.w !== 1 && "invisible")} aria-label={g.w === 1 ? t("ktaWon", { name: team.get(m.a)?.name ?? "" }) : undefined} aria-hidden={g.w !== 1} />
                      {t("ktaMap", { map: g.map })}
                      <Check className={cn("size-4 text-info-text", g.w !== 2 && "invisible")} aria-label={g.w === 2 ? t("ktaWon", { name: team.get(m.b)?.name ?? "" }) : undefined} aria-hidden={g.w !== 2} />
                    </span>
                    <ClassIcons classes={g.b} lang={lang} className={g.w === 1 ? "opacity-45" : ""} />
                  </div>
                ))}
                {m.games.length === 1 && m.games[0].map && <p className="pl-7 text-xs text-muted-foreground">{t("ktaMap", { map: m.games[0].map })}</p>}
              </div>
  );
  const roundName = (r: string) => { const k = ROUNDS.find((x) => x === r); return k ? t(`ktaRound_${k}`) : r; };
  return (
    <div className="space-y-10">
      <header className="space-y-3">
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{x.name}</h1>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-muted-foreground">
          <span className="flex items-center gap-1.5"><CalendarDays className="size-4" aria-hidden />{dateRange(x.from, x.to, lang)}</span>
          {x.teams.length > 0 && <span className="flex items-center gap-1.5"><Users className="size-4" aria-hidden />{t("ktaTeams", { n: x.teams.length })}</span>}
          {reg && !stage && <span>{t("ktaRegister", { dates: lang === "en" ? reg.replace("du ", "").replace(" au ", " to ") : reg })}</span>}
          <a href={ktaUrl(x, lang)} target="_blank" rel="noopener" className="inline-flex min-h-8 items-center gap-1 font-semibold text-info-text hover:underline">{t("ktaOpen")} <ExternalLink className="size-3.5" aria-hidden /></a>
        </div>
      </header>
      {x.stages.length > 1 && <nav aria-label={t("ktaStages")} className="flex flex-wrap gap-2">{x.stages.map((s) => chip(`${base}?phase=${s.id}`, stageName(s.name), s === stage))}</nav>}
      {stage && !stage.standings.length && <p className="text-sm text-muted-foreground">{t("ktaLegend")}</p>}
      {stage && !stage.standings.length && rounds.map((r) => (
        <section key={r} className="space-y-3">
          <SectionTitle>{roundName(r)}</SectionTitle>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{stage.matches.filter((m) => m.round === r).map(card)}</div>
        </section>
      ))}
      {stage && stage.standings.length > 0 && (
        <div className="grid gap-10 lg:grid-cols-[2fr_3fr]">
          <section className="space-y-3">
            <SectionTitle>{t("ktaStandings")}</SectionTitle>
            <ShowMore kind="items" initial={16} step={32} items={stage.standings.map((s) => {
              const k = team.get(s.team);
              return (
                <div key={s.team} className="flex min-h-11 items-center gap-3 border-b border-border/60 py-1.5 text-sm">
                  <span className="w-7 shrink-0 text-right font-bold text-muted-foreground tabular-nums">{s.rank}</span>
                  <span className="min-w-0 flex-1"><span className="font-semibold">{k?.name}</span><span className="block truncate text-xs text-muted-foreground">{k?.players.join(", ")}</span></span>
                  {s.points > 0 && <span className="shrink-0 tabular-nums">{t("ktaPoints", { n: s.points })}</span>}
                </div>
              );
            })} />
          </section>
          <section className="min-w-0 space-y-3">
            <SectionTitle>{t("ktaMatches")}</SectionTitle>
            {rounds.length > 1 && <nav aria-label={t("ktaRounds")} className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">{rounds.map((r) => chip(`${base}?phase=${stage.id}&ronde=${encodeURIComponent(r)}`, r.replace(/^R(?=\d)/, t("ktaRound") + " "), r === round))}</nav>}
            <ShowMore key={round} kind="items" className="grid gap-3 sm:grid-cols-2" initial={16} step={16} items={matches.map(card)} />
          </section>
        </div>
      )}
      <KtaMeta list={[x]} hint={t("ktaClassesOne")} />
      {!stage && inOrder(x).length > 0 && (
        <section className="space-y-3">
          <SectionTitle hint={t("ktaParis")}>{t("ktaCalendar")}</SectionTitle>
          <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {inOrder(x).map((d, i) => <li key={i} className="flex min-h-11 items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 text-sm"><span className="font-semibold">{d.name}</span><span className="text-muted-foreground tabular-nums">{d.when}</span></li>)}
          </ul>
        </section>
      )}
      {!stage && x.teams.length > 0 && (
        <section className="space-y-3">
          <SectionTitle>{t("ktaTeamsTitle")}</SectionTitle>
          <ShowMore kind="items" className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3" initial={24} step={48} items={x.teams.map((k) => <div key={k.id} className="rounded-xl border border-border bg-card px-4 py-2.5 text-sm"><p className="font-semibold">{k.name}</p><p className="text-xs text-muted-foreground">{k.players.join(", ")}</p></div>)} />
        </section>
      )}
      <KtaCredit href={ktaUrl(x, lang)} />
      <DofusSources />
    </div>
  );
}
