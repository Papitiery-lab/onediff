import { io } from "next/cache";
import { ArrowRight } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { requestTime } from "@/esport/components/format";
import { VideoCard } from "@/games/aoe4/components/video-card";
import { latest } from "@/games/aoe4/youtube/feed";
import { getChampions, getItems, getRunes, patchLabel, type Lang } from "@/games/lol/data/ddragon";
import { getPatchChanges, getPatches } from "@/games/lol/data/patch";
import { regionOf } from "@/games/lol/esport/region";
import { MatchRow, TeamLogo, tournamentHref } from "@/games/lol/esport/components";
import { getOverview } from "@/games/lol/esport/data";
import { matchLists } from "@/games/lol/esport/model";
import { getProTierList } from "@/games/lol/tierlist/leaguepedia";
import { champKey } from "@/games/lol/tierlist/pro";
import { lolVideos } from "@/games/lol/youtube/client";
import { compact, shortDate } from "@/i18n/format";
import { cn } from "@/lib/utils";

function Heading({ title, href, more }: { title: string; href: string; more: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <h2 className="text-lg font-semibold">{title}</h2>
      <Link href={href} className="inline-flex items-center gap-1 text-sm text-brand-text hover:underline">
        {more} <ArrowRight className="size-3.5" aria-hidden />
      </Link>
    </div>
  );
}

/** Next matches, latest results and the last winners. */
export async function EsportBlock() {
  const [o, t, tn, lang] = await Promise.all([getOverview(), getTranslations("LolEsport"), getTranslations("Nav"), getLocale() as Promise<Lang>]);
  if (!o) return null;
  await io();
  const now = requestTime();
  const { live, upcoming, results } = matchLists(o.matches, now);
  const next = [...live, ...upcoming].slice(0, 3);
  const pages = new Map(o.tournaments.map((x) => [x.page, x]));
  const tournament = (page: string) => {
    const x = pages.get(page);
    return x ? { name: x.name, href: tournamentHref(x.page) } : undefined;
  };
  const winners = o.tournaments
    .filter((x) => x.winner)
    .sort((a, b) => b.end.localeCompare(a.end))
    .slice(0, 4);
  const lists = [
    { title: t("upcoming"), items: next },
    { title: t("results"), items: results.slice(0, 3) },
  ];
  return (
    <section className="space-y-4">
      <Heading title={tn("esport")} href="/lol/esport" more={t("seeAll")} />
      <div className="grid gap-6 lg:grid-cols-2">
        {lists.map((l) =>
          l.items.length === 0 ? null : (
            <div key={l.title} className="min-w-0 space-y-2">
              <h3 className="text-sm font-semibold text-muted-foreground">{l.title}</h3>
              <ul className="space-y-3">
                {l.items.map((m) => (
                  <li key={m.id}>
                    <MatchRow m={m} teams={o.teams} t={t} lang={lang} now={now} tournament={tournament(m.tournament)} />
                  </li>
                ))}
              </ul>
            </div>
          ),
        )}
      </div>
      {winners.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-sm font-semibold text-muted-foreground">{t("winners")}</h3>
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {winners.map((x) => (
              <li key={x.page}>
                <Link
                  href={tournamentHref(x.page)}
                  className="flex items-center gap-3 rounded-xl border border-border bg-card p-3 transition-colors hover:border-brand/60"
                >
                  <TeamLogo name={x.winner} teams={o.teams} size={40} />
                  <span className="min-w-0">
                    <span className="block truncate font-semibold">{x.winner}</span>
                    <span className="block truncate text-xs text-muted-foreground">{x.name}</span>
                    {regionOf(x.name, lang) && <span className="block truncate text-xs text-muted-foreground">{regionOf(x.name, lang)}</span>}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

const TIER_CLS: Record<string, string> = {
  "S+": "bg-brand text-background",
  S: "bg-mustard text-background",
  A: "bg-teal text-background",
};

/** The strongest pro picks of the month, with the patch's changes next to them. */
export async function MetaBlock() {
  const [pro, patches, t, tt, lang] = await Promise.all([
    getProTierList(),
    getPatches(1),
    getTranslations("LolHome"),
    getTranslations("LolTierList"),
    getLocale() as Promise<Lang>,
  ]);
  // Leaguepedia writes champion names in English: match them on the English list, show the visitor's language.
  const [champions, localList] = await Promise.all([getChampions("en"), getChampions(lang)]);
  const local = new Map(localList.map((c) => [c.key, c]));
  const byName = new Map(champions.map((c) => [champKey(c.name), local.get(c.key)]));
  const top = (pro?.rows ?? []).filter((r) => r.games > 0).slice(0, 6);
  const changes = patches[0] ? await getPatchChanges(patches[0].name) : null;
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {top.length === 0 && (
        <section className="min-w-0 space-y-3">
          <Heading title={t("proTierList")} href="/lol/tier-list" more={t("seeAll")} />
          <Link href="/lol/tier-list" className="block rounded-xl border border-border bg-card p-4 text-sm font-medium transition hover:border-info">
            {t("openTierList")}
          </Link>
        </section>
      )}
      {top.length > 0 && (
        <section className="min-w-0 space-y-3">
          <Heading title={t("proTierList")} href="/lol/tier-list?source=pro" more={t("seeAll")} />
          <ul className="divide-y divide-border rounded-xl border border-border bg-card px-4">
            {top.map((r) => {
              const c = byName.get(champKey(r.champion));
              return (
                <li key={`${r.champion}:${r.role}`} className="flex items-center gap-3 py-2 text-sm">
                  <span className={cn("inline-block min-w-8 rounded-md px-1.5 py-0.5 text-center text-xs font-semibold", TIER_CLS[r.tier] ?? "border border-border")}>
                    {r.tier}
                  </span>
                  {c && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={c.icon} alt="" width={28} height={28} loading="lazy" className="size-7 rounded-md" />
                  )}
                  <span className="min-w-0 flex-1 truncate font-medium">{c?.name ?? r.champion}</span>
                  <span className="text-xs text-muted-foreground">{tt(`roles.${r.role}`)}</span>
                  <span className="w-14 text-right font-mono text-xs tabular-nums">{Math.round(r.presence * 100)} %</span>
                </li>
              );
            })}
          </ul>
        </section>
      )}
      {!changes && (
        <section className="min-w-0 space-y-3">
          <Heading title={t("patches")} href="/lol/patchs" more={t("seeAll")} />
          <Link href="/lol/patchs" className="block rounded-xl border border-border bg-card p-4 text-sm font-medium transition hover:border-info">
            {t("openPatches")}
          </Link>
        </section>
      )}
      {changes && patches[0] && (
        <section className="min-w-0 space-y-3">
          <Heading title={t("patchTitle", { patch: patchLabel(patches[0].name) })} href="/lol/patchs" more={t("seeAll")} />
          <div className="space-y-3 rounded-xl border border-border bg-card p-4">
            <p className="text-sm text-muted-foreground">{t("patchCount", { champions: changes.champions.length, items: changes.items.length })}</p>
            <ul className="flex flex-wrap gap-2">
              {changes.champions.slice(0, 12).map((ch) => (
                <li key={ch.id}>
                  <Link
                    href={`/lol/champions/${ch.id}`}
                    title={ch.name}
                    className={cn(
                      "block rounded-lg border-2 p-0.5",
                      ch.effect === "up" ? "border-success" : ch.effect === "down" ? "border-danger" : "border-border",
                    )}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={ch.icon} alt={ch.name} width={40} height={40} loading="lazy" className="size-10 rounded-md" />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
    </div>
  );
}

/** The four latest videos, in the visitor's language first. */
export async function VideosBlock() {
  const [all, t, lang] = await Promise.all([lolVideos(), getTranslations("LolHome"), getLocale() as Promise<Lang>]);
  if (all.length === 0) return null;
  const mine = all.filter((v) => v.lang === lang);
  const list = latest(mine.length >= 4 ? mine : all, 4);
  const tv = await getTranslations("LolVideos");
  return (
    <section className="space-y-3">
      <Heading title={tv("title")} href="/lol/videos" more={t("seeAll")} />
      <div className="grid grid-cols-2 gap-x-2 gap-y-4 sm:gap-x-3 lg:grid-cols-4">
        {list.map((v) => (
          <VideoCard
            key={v.id}
            video={v}
            meta={[v.channel, v.published && shortDate(v.published, lang), v.views != null && tv("views", { n: compact(v.views, lang) })].filter(Boolean).join(" · ")}
          />
        ))}
      </div>
    </section>
  );
}

/** Champions, items and runes: the encyclopedia, with its counts. */
export async function Tiles() {
  const lang = (await getLocale()) as Lang;
  const t = await getTranslations("Lol");
  const [champions, items, runes] = await Promise.all([getChampions(lang), getItems(lang), getRunes(lang)]);
  const links = [
    { href: "/lol/champions", label: t("champions"), n: champions.length },
    { href: "/lol/objets", label: t("items"), n: items.length },
    { href: "/lol/runes", label: t("runes"), n: runes.reduce((s, p) => s + p.keystones.length + p.rows.flat().length, 0) },
  ];
  return (
    <ul className="grid gap-3 sm:grid-cols-3">
      {links.map((l, i) => (
        <li key={l.href}>
          <Link
            href={l.href}
            className={cn(
              "flex items-baseline justify-between gap-2 rounded-xl border border-border bg-card p-4 font-medium transition-colors hover:border-brand/60",
              i === 0 && "shadow-stack mr-2.5 mb-2.5",
            )}
          >
            {l.label}
            <span className="score text-sm text-muted-foreground">{l.n}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
