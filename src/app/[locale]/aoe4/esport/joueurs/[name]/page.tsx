import { pick } from "@/i18n/format";
import { Link } from "@/i18n/navigation";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ExternalLink } from "lucide-react";
import { PageSources } from "@/components/common/page-sources";
import { Card, CardContent } from "@/components/ui/card";
import { matchDate, tournamentHref } from "@/esport/components/format";
import { PlayerName } from "@/esport/components/match";
import { aoe4Player } from "@/esport/liquipedia/client";
import { proPlayerCivs } from "@/esport/pro-meta-data";
import { civLabel } from "@/games/aoe4/aoe4world/labels";
import { flagSrc } from "@/games/aoe4/components/civ-flag";
import { pct } from "@/i18n/format";
import { profileFromLinks, proProfileId } from "@/esport/pros";
import { getTranslations, getLocale } from "next-intl/server";

/** The civilizations this pro played in the latest big tournaments, with their win rate. */
async function ProCivs({ name }: { name: string }) {
  const lang = (await getLocale()) as Lang;
  const rows = (await proPlayerCivs(name).catch(() => [])).slice(0, 8);
  if (rows.length === 0) return null;
  return (
    <section className="space-y-2">
      <h2 className="text-lg font-semibold">{pick(lang, "Civilisations jouées en tournoi", "Civilizations played in tournaments")}</h2>
      <p className="text-sm text-muted-foreground">
        {pick(lang, "Dans les derniers grands tournois (S et A). Peu de parties : à lire comme une tendance.", "In the latest big tournaments (S and A tiers). Few games: read it as a trend.")}
      </p>
      <Card size="sm">
        <CardContent className="divide-y divide-border">
          {rows.map((r) => (
            <div key={r.civ} className="flex items-center gap-3 py-2 text-sm">
              {/* eslint-disable-next-line @next/next/no-img-element -- tiny static flag */}
              <img src={flagSrc(r.civ)} alt="" width={30} height={20} loading="lazy" className="h-5 w-[30px] shrink-0 rounded-[2px] object-cover" />
              <span className="min-w-0 flex-1 truncate font-medium">{civLabel(r.civ, lang)}</span>
              <span className="tabular-nums text-muted-foreground">
                {r.wins}/{r.games}
              </span>
              <span className="w-14 text-right font-semibold tabular-nums">{pct((r.wins / r.games) * 100, lang)}</span>
            </div>
          ))}
        </CardContent>
      </Card>
    </section>
  );
}

/** The pro's ranked games, which 1DIFF analyses: tournament games themselves are private lobbies. */
async function ProGames({ name, links }: { name: string; links: { url: string }[] }) {
  const t = await getTranslations("EsportPro");
  const id = profileFromLinks(links) ?? (await proProfileId(name));
  return (
    <section className="space-y-2 rounded-lg border border-brand/40 bg-brand/5 p-4">
      <h2 className="text-lg font-semibold">{t("proTitle", { name })}</h2>
      {id ? (
        <>
          <p className="max-w-2xl text-sm text-muted-foreground">{t("proText")}</p>
          <Link href={`/aoe4/joueurs/${id}`} className="inline-flex text-sm font-medium text-brand-text hover:underline">
            {t("proCta")} →
          </Link>
        </>
      ) : (
        <p className="text-sm text-muted-foreground">{t("proUnknown")}</p>
      )}
    </section>
  );
}
import { cn } from "@/lib/utils";
import { useTranslations } from "next-intl";
import type { Lang } from "@/i18n/format";

type Params = { name: string };

export async function generateMetadata({ params }: { params: Promise<Params> }) {
  return { title: `${decodeURIComponent((await params).name).replace(/_/g, " ")} · E-sport` };
}

const STATUS = (lang: string): Record<string, string> => ({ Active: pick(lang, "En activité", "Active"), Inactive: pick(lang, "Inactif", "Inactive"), Retired: pick(lang, "Retraité", "Retired") });
/** "1st" → "1er", "3rd - 4th" → "3e–4e". */
const frPlace = (p: string | null) =>
  p
    ?.replace(/\b1st\b/g, "1er")
    .replace(/\b(\d+)(nd|rd|th)\b/g, "$1e")
    .replace(/\s*-\s*/g, "–") ?? "";

function TournamentLink({ page, name }: { page: string | null; name: string }) {
  return page ? (
    <Link href={tournamentHref(page)} className="truncate hover:text-brand-text hover:underline">
      {name}
    </Link>
  ) : (
    <span className="truncate">{name}</span>
  );
}

async function PlayerSheet({ params }: { params: Promise<Params> }) {
  const lang = (await getLocale()) as Lang;
  const t = await getTranslations("Aoe4EsportPlayer");
  const page = decodeURIComponent((await params).name);
  const p = await aoe4Player(page);
  if (p === "missing") notFound();
  if (!p) {
    // Liquipedia is busy: still show what 1DIFF knows by itself (ranked games, civs in tournaments).
    const name = page.replace(/_/g, " ");
    return (
      <article className="space-y-6">
        <header className="space-y-2">
          <Link href="/aoe4/esport" className="text-sm text-muted-foreground hover:text-foreground">
            {t("esports")}</Link>
          <h1 className="font-pixel text-3xl">{name}</h1>
          <p className="text-sm text-muted-foreground">
            {t("liquipediaIsnTAnsweringRight")}{" "}
            <a className="underline underline-offset-2" href={`https://liquipedia.net/ageofempires/${page}`}>
              {t("theirPageOnLiquipedia")}</a>
            .
          </p>
        </header>
        <Suspense fallback={null}>
          <ProGames name={name} links={[]} />
        </Suspense>
        <Suspense fallback={null}>
          <ProCivs name={name} />
        </Suspense>
      </article>
    );
  }
  const facts = (
    [
      ["Nom", p.realName],
      ["Pays", p.country],
      [pick(lang, "Équipe", "Team"), p.team],
      [pick(lang, "Statut", "Status"), p.status && (STATUS(lang)[p.status] ?? p.status)],
      ["Gains", p.earnings],
      ["Classement (MMR)", p.rating],
    ] as [string, string | null][]
  ).filter(([, v]) => v);
  const wins = p.matches.filter((m) => m.win === true).length;
  const losses = p.matches.filter((m) => m.win === false).length;

  return (
    <article className="space-y-8">
      <header className="space-y-3">
        <Link href="/aoe4/esport" className="text-sm text-muted-foreground hover:text-foreground">
          {t("esports")}</Link>
        <h1 className="font-pixel text-3xl">{p.name}</h1>
        <dl className="flex flex-wrap gap-x-8 gap-y-2 text-sm">
          {facts.map(([k, v]) => (
            <div key={k}>
              <dt className="text-xs text-muted-foreground">{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
        {p.links.length > 0 && (
          <ul className="flex flex-wrap gap-3 text-sm">
            {p.links.map((l) => (
              <li key={l.url}>
                <a href={l.url} className="inline-flex items-center gap-1 text-muted-foreground hover:text-brand-text">
                  {l.label}
                  <ExternalLink className="size-3" aria-hidden />
                </a>
              </li>
            ))}
          </ul>
        )}
      </header>

      <Suspense fallback={null}>
        <ProGames name={p.name} links={p.links} />
      </Suspense>

      <Suspense fallback={null}>
        <ProCivs name={p.name} />
      </Suspense>

      <div className="grid gap-8 lg:grid-cols-2">
        {p.matches.length > 0 && (
          <section className="min-w-0 space-y-2">
            <h2 className="text-lg font-semibold">
              {t("latestMatches")}{" "}
              <span className="text-sm font-normal text-muted-foreground">
                {wins} {t("win")}{wins > 1 ? "s" : ""}, {losses} {t("loss")}{losses > 1 ? "s" : ""}
              </span>
            </h2>
            <Card size="sm">
              <CardContent className="divide-y divide-border">
                {p.matches.map((m, i) => (
                  <div key={i} className="flex items-center gap-3 py-2 text-sm">
                    <span
                      className={cn(
                        "w-10 shrink-0 text-center font-pixel text-xs tabular-nums",
                        m.win === true ? "text-success" : m.win === false ? "text-danger" : "text-muted-foreground",
                      )}
                    >
                      {m.score ? `${m.score[0]}–${m.score[1]}` : "–"}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex min-w-0 gap-1">
                        <span className="shrink-0 text-muted-foreground">{t("vs")}</span>
                        <PlayerName name={m.opponent} />
                      </span>
                      <span className="flex min-w-0 text-xs text-muted-foreground">
                        <TournamentLink page={m.page} name={m.tournament} />
                      </span>
                    </span>
                    <span className="shrink-0 text-xs text-muted-foreground">{matchDate(m.date, lang)?.split(",")[0]}</span>
                  </div>
                ))}
              </CardContent>
            </Card>
          </section>
        )}

        {p.results.length > 0 && (
          <section className="min-w-0 space-y-2">
            <h2 className="text-lg font-semibold">{t("achievements")}</h2>
            <Card size="sm">
              <CardContent className="divide-y divide-border">
                {p.results.map((r, i) => (
                  <div key={i} className="flex items-center gap-3 py-2 text-sm">
                    <span className={cn("w-12 shrink-0 font-pixel text-xs", r.place?.startsWith("1st") && "text-mustard-text")}>{frPlace(r.place)}</span>
                    <span className="min-w-0 flex-1">
                      <span className="flex min-w-0">
                        <TournamentLink page={r.page} name={r.tournament} />
                      </span>
                      <span className="block text-xs text-muted-foreground">{[r.date, r.tier].filter(Boolean).join(" · ")}</span>
                    </span>
                    <span className="shrink-0 tabular-nums">{r.prize}</span>
                  </div>
                ))}
              </CardContent>
            </Card>
          </section>
        )}
      </div>

      <PageSources
        summary={
          <>
            <a className="underline underline-offset-2" href={p.url}>
              Liquipedia
            </a>
            ,{" "}
            <a className="underline underline-offset-2" href="https://creativecommons.org/licenses/by-sa/3.0/">
              CC BY-SA
            </a>
          </>
        }
      >
        {t("playerLiquipediaPage")}{" "}{p.name} {t("refreshedEveryFewHours")}</PageSources>
    </article>
  );
}

export default function PlayerPage({ params }: PageProps<"/[locale]/aoe4/esport/joueurs/[name]">) {
  const t = useTranslations("Aoe4EsportPlayer");
  return (
    <Suspense fallback={<p className="animate-pulse text-muted-foreground">{t("loadingThePlayer")}</p>}>
      <PlayerSheet params={params as Promise<Params>} />
    </Suspense>
  );
}
