import { SectionTitle } from "@/components/common/section-title";
import { BarList } from "@/components/common/bar-list";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { seoMetadata } from "@/core/site/seo";
import { pct, type Lang } from "@/i18n/format";
import learnsets from "@/games/pokemon/data/learnsets.json";
import {
  abilityName, ABILITIES, bst, descText, itemName, MOVES, moveName, SPECIES, speciesById, speciesByName, speciesName, statValue, STATS, toId, typeMatchups,
} from "@/games/pokemon/dex";
import { ItemIcon, MonSprite, TypeBadgeView } from "@/games/pokemon/components/marks";
import { CreatorAdvice } from "@/games/pokemon/components/creator-advice";
import { PokemonSources } from "@/games/pokemon/components/sources";
import { getMeta } from "@/games/pokemon/stats/client";
import type { Share } from "@/games/pokemon/stats/smogon";

export function generateStaticParams() {
  return SPECIES.map((s) => ({ id: s.id }));
}

export async function generateMetadata({ params }: PageProps<"/[locale]/pokemon-champions/pokemon/[id]">) {
  const { id } = await params;
  const s = speciesById(id);
  const [t, locale] = await Promise.all([getTranslations("Pokemon"), getLocale()]);
  if (!s) return {};
  return seoMetadata({ path: `/pokemon-champions/pokemon/${id}`, locale, title: t("detailTitle", { name: speciesName(s, locale as Lang) }), description: t("detailDescription", { name: speciesName(s, locale as Lang) }) });
}

const BAR = ["bg-success", "bg-brand", "bg-mustard", "bg-info", "bg-pink", "bg-teal"];

export default function PokemonPage({ params }: PageProps<"/[locale]/pokemon-champions/pokemon/[id]">) {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-muted/60" />}>
      <Body params={params} />
    </Suspense>
  );
}

function Shares({ list, label, lang, render }: { list: Share[]; label: string; lang: Lang; render: (name: string) => React.ReactNode }) {
  if (list.length === 0) return null;
  const top = list.slice(0, 6);
  const max = Math.max(...top.map(([, p]) => p), 1);
  return (
    <div className="space-y-3 rounded-2xl border border-border bg-background/40 p-4">
      <h3 className="text-sm font-semibold">{label}</h3>
      <BarList tone="good" min={0} max={max} items={top.map(([name, p]) => ({ key: name, name: render(name), value: p, display: pct(p, lang, 1) }))} />
    </div>
  );
}

async function Body({ params }: { params: PageProps<"/[locale]/pokemon-champions/pokemon/[id]">["params"] }) {
  const { id } = await params;
  const s = speciesById(id);
  if (!s) notFound();
  const [t, lang, meta] = await Promise.all([getTranslations("Pokemon"), getLocale() as Promise<Lang>, getMeta()]);
  const m = meta?.mons.find((x) => toId(x.name) === s.id);
  const forms = SPECIES.filter((x) => x.base === s.base && x.id !== s.id);
  const moves = ((learnsets as Record<string, string[]>)[s.id] ?? []).filter((x) => MOVES[x]).sort((a, b) => MOVES[b].bp - MOVES[a].bp);
  const matchups = typeMatchups(s.types);
  const groups: [string, (x: number) => boolean][] = [
    ["×4", (x) => x === 4],
    ["×2", (x) => x === 2],
    ["×½", (x) => x === 0.5],
    ["×¼", (x) => x === 0.25],
    ["×0", (x) => x === 0],
  ];
  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-center gap-5">
        <MonSprite species={s} size={120} />
        <div className="space-y-2">
          <h1 className="text-4xl font-semibold tracking-tight">{speciesName(s, lang)}</h1>
          <div className="flex flex-wrap items-center gap-1.5">
            {s.types.map((x) => (
              <TypeBadgeView key={x} type={x} lang={lang} />
            ))}
            {s.mega && <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-bold uppercase">{t("formeMega")}</span>}
          </div>
          <div className="flex flex-wrap gap-3 text-sm">
            <Link href={`/pokemon-champions/constructeur?add=${s.id}`} className="font-medium text-brand-text hover:underline">{t("addToBuilder")}</Link>
            <Link href={`/pokemon-champions/simulateur?a=${s.id}`} className="font-medium text-brand-text hover:underline">{t("simulate")}</Link>
            {forms.map((f) => (
              <Link key={f.id} href={`/pokemon-champions/pokemon/${f.id}`} className="text-muted-foreground hover:text-foreground hover:underline">{speciesName(f, lang)}</Link>
            ))}
          </div>
        </div>
      </header>

      <section className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-3 rounded-xl border border-border bg-card p-5">
          <h2 className="text-xl font-bold">{t("baseStats")}</h2>
          <ul className="space-y-2">
            {STATS.map((k, i) => (
              <li key={k} className="grid grid-cols-[4.5rem_2.5rem_1fr_8rem] items-center gap-2 text-sm">
                <span className="text-muted-foreground">{t(`stat.${k}`)}</span>
                <span className="font-mono tabular-nums">{s.stats[i]}</span>
                <span className="h-2 overflow-hidden rounded-full bg-muted">
                  <span className={`block h-full rounded-full ${BAR[i]}`} style={{ width: `${Math.min(100, (s.stats[i] / 200) * 100)}%` }} />
                </span>
                <span className="text-right font-mono text-xs tabular-nums text-muted-foreground">
                  {statValue(k, s.stats[i], 0, 0)}–{statValue(k, s.stats[i], 32, k === "hp" ? 0 : 1)}
                </span>
              </li>
            ))}
          </ul>
          <p className="flex justify-between text-sm font-semibold">
            <span>{t("total")}</span>
            <span className="font-mono tabular-nums">{bst(s)}</span>
          </p>
          <p className="text-xs text-muted-foreground">{t("statsHint")}</p>
        </div>
        <div className="space-y-4 rounded-xl border border-border bg-card p-5">
          <h2 className="text-xl font-bold">{t("abilities")}</h2>
          <ul className="space-y-2">
            {s.abilities.map((a) => (
              <li key={a}>
                <p className="font-medium">{abilityName(a, lang)}</p>
                <p className="text-sm text-muted-foreground">{descText(ABILITIES[a], lang)}</p>
              </li>
            ))}
          </ul>
          <SectionTitle className="pt-2">{t("matchups")}</SectionTitle>
          <ul className="space-y-1.5 text-sm">
            {groups.map(([label, f]) => {
              const list = matchups.filter((x) => f(x.mult));
              if (!list.length) return null;
              return (
                <li key={label} className="flex flex-wrap items-center gap-1.5">
                  <span className="w-8 font-mono text-xs font-bold">{label}</span>
                  {list.map((x) => (
                    <TypeBadgeView key={x.type} type={x.type} lang={lang} />
                  ))}
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      {m && (
        <section className="space-y-4 rounded-xl border border-border bg-card p-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <SectionTitle>{t("inMeta")}</SectionTitle>
            <p className="text-sm text-muted-foreground">
              {t("metaRank", { rank: m.rank, usage: pct(m.usage, lang, 1) })} · {meta?.month}
            </p>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            <Shares lang={lang} list={m.moves} label={t("topMoves")} render={(n) => moveName(toId(n), lang)} />
            <Shares lang={lang} list={m.items} label={t("topItems")} render={(n) => (<><ItemIcon name={n} size={22} />{itemName(toId(n), lang) === toId(n) ? n : itemName(toId(n), lang)}</>)} />
            <Shares lang={lang} list={m.abilities} label={t("abilities")} render={(n) => abilityName(n, lang)} />
            <Shares lang={lang} list={m.spreads} label={t("topSpreads")} render={(n) => <span className="font-mono text-xs">{n.replace(":", " · ")}</span>} />
            <Shares
              lang={lang}
              list={m.teammates}
              label={t("topTeammates")}
              render={(n) => {
                const mate = speciesByName(n);
                return mate ? <Link href={`/pokemon-champions/pokemon/${mate.id}`} className="flex items-center gap-2 hover:underline"><MonSprite species={mate} size={24} />{speciesName(mate, lang)}</Link> : n;
              }}
            />
          </div>
          <p className="text-xs text-muted-foreground">{t("spreadHint")}</p>
        </section>
      )}

      <section className="space-y-3">
        <SectionTitle>{t("learnset", { n: moves.length })}</SectionTitle>
        {/* One compact block per attack: nothing is cut on a phone, the effect goes under the line. */}
        <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border text-sm">
          {moves.map((mid) => {
            const mv = MOVES[mid];
            return (
              <li key={mid} className="px-3 py-2">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span className="min-w-0 font-medium">{moveName(mid, lang)}</span>
                  <TypeBadgeView type={mv.type} lang={lang} />
                  <span className="text-muted-foreground">{t(`cat.${mv.cat}`)}</span>
                  <span className="ml-auto font-mono tabular-nums" title={String(mv.bp || "")}>{mv.bp || "–"}</span>
                </div>
                {descText(mv, lang) && <p className="mt-0.5 text-xs leading-snug text-muted-foreground">{descText(mv, lang)}</p>}
              </li>
            );
          })}
        </ul>
      </section>
      <CreatorAdvice names={[speciesName(s, "fr"), speciesName(s, "en")]} />
      <PokemonSources smogon />
    </div>
  );
}

