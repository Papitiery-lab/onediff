import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { seoMetadata } from "@/core/site/seo";
import { intlLocale, type Lang } from "@/i18n/format";
import { factionOf, tx } from "@/games/dow4/data";
import { ALL_ENTRIES, KIND_SLUG, SLUG_KIND, entryById, entryHref, madeIn, producedBy, sourceLabel, type Entry, type Ref } from "@/games/dow4/codex";
import { EntryArt } from "@/games/dow4/components/entry-art";
import { MetabotCredit, TierBadge, Unsure, VersionBadge, costParts, isUncertain } from "@/games/dow4/components/entry-ui";

export const generateStaticParams = () => ALL_ENTRIES.map((e) => ({ kind: KIND_SLUG[e.kind], id: e.id }));

const find = (kind: string, id: string) => {
  const k = SLUG_KIND[kind];
  return k ? entryById(id, k) : undefined;
};

export async function generateMetadata({ params }: PageProps<"/[locale]/dow4/encyclopedie/[kind]/[id]">) {
  const { kind, id } = await params;
  const e = find(kind, id);
  const [t, locale] = await Promise.all([getTranslations("Dow4"), getLocale()]);
  if (!e) return {};
  const vars = { name: e.name, faction: factionOf(e.faction).name };
  return seoMetadata({ path: `/dow4/encyclopedie/${kind}/${id}`, locale, title: t("entrySeoTitle", vars), description: t("entrySeoText", vars) });
}

const H2 = ({ children }: { children: React.ReactNode }) => <h2 className="mb-3 text-lg font-bold">{children}</h2>;

export default async function Dow4EntryPage({ params }: PageProps<"/[locale]/dow4/encyclopedie/[kind]/[id]">) {
  const { kind, id } = await params;
  const e: Entry | undefined = find(kind, id);
  if (!e) notFound();
  const [t, lang] = await Promise.all([getTranslations("Dow4"), getLocale() as Promise<Lang>]);
  const f = factionOf(e.faction);
  const date = new Date(`${e.date}T12:00:00Z`).toLocaleDateString(intlLocale(lang), { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  const parts = costParts(e.cost, t);
  const roleText = e.kind === "unit" ? t(`role${e.role[0].toUpperCase()}${e.role.slice(1)}` as "roleLine") : e.kind === "building" ? t(`bk${e.bk[0].toUpperCase()}${e.bk.slice(1)}` as "bkHq") : t("kindCommander");

  const stats: { k: string; v: React.ReactNode }[] = [];
  if (e.hp) stats.push({ k: t("statHp"), v: <>{e.hp}{isUncertain(e, "hp") && <Unsure />}</> });
  if (e.armor) stats.push({ k: t("statArmor"), v: e.armor });
  if (e.kind === "commander" && e.invuln) stats.push({ k: t("statInvuln"), v: e.invuln });
  if (e.kind === "unit" && e.squad) stats.push({ k: t("statSquad"), v: e.squad });
  if (parts.length > 0 || e.cost?.note) stats.push({ k: t("statCost"), v: <>{parts.join(" · ")}{isUncertain(e, "cost") && <Unsure />}{e.cost?.note && <span className="mt-1 block text-xs font-normal text-muted-foreground">{tx(e.cost.note, lang)}</span>}</> });
  if (e.cost?.pop) stats.push({ k: t("statPop"), v: e.cost.pop });
  if (e.mb?.invuln) stats.push({ k: t("statInvulnPct"), v: `${e.mb.invuln} %` });
  if (e.mb?.dpsRanged != null || e.mb?.dpsMelee != null) stats.push({ k: t("statDps"), v: `${e.mb.dpsRanged ?? 0} ${t("statDpsRanged")} · ${e.mb.dpsMelee ?? 0} ${t("statDpsMelee")}` });
  if (e.mb?.build) stats.push({ k: t("statBuild"), v: `${e.mb.build} s` });
  if (e.kind === "building" && e.requires) stats.push({ k: t("requires"), v: tx(e.requires, lang) });

  const renderRef = (r: Ref, i: number) => {
    if (typeof r === "string") {
      const target = entryById(r);
      return (
        <li key={r} className="flex gap-2.5">
          <span aria-hidden className="mt-2 size-2 shrink-0 bg-(--c)" />
          {target ? <Link href={entryHref(target)} className="font-semibold underline-offset-2 hover:underline">{target.name}</Link> : r}
        </li>
      );
    }
    return (
      <li key={i} className="flex gap-2.5">
        <span aria-hidden className="mt-2 size-2 shrink-0 bg-(--c)" />
        {tx(r, lang)}
      </li>
    );
  };
  const refs = e.kind === "building" ? null : { strong: e.strong, weak: e.weak };
  const maker = e.kind === "unit" ? madeIn(e) : undefined;

  return (
    <div className="space-y-6" style={{ "--c": f.color, "--g": f.glow } as React.CSSProperties}>
      <p className="text-sm">
        <Link href={`/dow4/encyclopedie?faction=${f.id}${e.kind === "unit" ? "" : `&kind=${e.kind}`}`} className="text-muted-foreground hover:text-foreground">
          ← {t("backToList")} · {f.name}
        </Link>
      </p>

      <article className="dow-panel relative overflow-hidden p-5 sm:p-6">
        <EntryArt entry={e} size="hero" className="-mx-5 -mt-5 mb-4 w-[calc(100%+2.5rem)] border-0 border-b sm:-mx-6 sm:-mt-6 sm:w-[calc(100%+3rem)]" />
        <div className="flex flex-wrap items-center gap-2">
          {e.tier && <TierBadge tier={e.tier} />}
          <VersionBadge ver={e.ver} />
          <span className="rounded-full border border-border px-2.5 py-0.5 text-xs text-muted-foreground">{roleText}</span>
          {e.kind === "unit" && (
            <span className="rounded-full border border-border px-2.5 py-0.5 text-xs text-muted-foreground">
              {t("producedBy")} {maker ? <Link href={entryHref(maker)} className="font-semibold text-foreground hover:underline">{maker.name}</Link> : t("fromHq")}
            </span>
          )}
        </div>
        <h1 className="mt-2 text-4xl leading-none font-extrabold tracking-tight uppercase sm:text-5xl">{e.name}</h1>
        <p className="mt-2 text-muted-foreground">{tx(e.label, lang)}</p>
        {e.aka && e.aka.length > 0 && <p className="mt-1 text-xs text-muted-foreground">{t("aka")} : {e.aka.join(", ")}</p>}
        {stats.length > 0 && (
          <dl className="mt-5 grid gap-px overflow-hidden border border-border bg-border sm:grid-cols-2">
            {stats.map((s) => (
              <div key={s.k} className="bg-card px-3.5 py-2.5">
                <dt className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">{s.k}</dt>
                <dd className="font-mono text-sm font-bold">{s.v}</dd>
              </div>
            ))}
          </dl>
        )}
        {e.mb && <MetabotCredit className="mt-3" />}
      </article>

      {(e.kind === "unit" || e.kind === "commander") && e.weapons.length > 0 && (
        <section>
          <H2>{t("weaponsTitle")}</H2>
          <ul className="grid gap-2 md:grid-cols-2">
            {e.weapons.map((w) => (
              <li key={w.name} className="border border-border bg-card px-3.5 py-2.5">
                <p className="flex items-baseline gap-2 font-semibold">{w.name}<span className="text-xs font-normal text-muted-foreground">{w.kind === "melee" ? t("kindMelee") : t("kindRanged")}</span></p>
                <p className="text-sm text-muted-foreground">{lang === "en" ? w.en : w.fr}</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      {e.kind === "commander" && (
        <section className="grid gap-4 md:grid-cols-2">
          <div>
            <H2>{t("gearTitle")}</H2>
            <ul className="space-y-2 text-sm">{e.gear.map((g, i) => <li key={i} className="flex gap-2.5"><span aria-hidden className="mt-2 size-2 shrink-0 bg-(--c)" />{tx(g, lang)}</li>)}</ul>
          </div>
          <div>
            <H2>{t("stratagemTitle")}</H2>
            <p className="text-sm">{tx(e.stratagem, lang)}</p>
          </div>
        </section>
      )}

      {refs && (refs.strong.length > 0 || refs.weak.length > 0) && (
        <section className="grid gap-4 md:grid-cols-2">
          {refs.strong.length > 0 && <div><H2>{t("strongTitle")}</H2><ul className="space-y-2 text-sm">{refs.strong.map(renderRef)}</ul></div>}
          {refs.weak.length > 0 && <div><H2>{t("weakTitle")}</H2><ul className="space-y-2 text-sm">{refs.weak.map(renderRef)}</ul></div>}
        </section>
      )}

      {e.kind === "building" && (
        <section className="grid gap-4 md:grid-cols-2">
          {e.produces.length > 0 && (
            <div>
              <H2>{t("produces")}</H2>
              <ul className="flex flex-wrap gap-2">
                {producedBy(e).map((u) => (
                  <li key={u.id}><Link href={entryHref(u)} className="inline-flex min-h-9 items-center border border-border bg-muted px-3 py-1.5 text-sm font-semibold hover:border-(--c)">{u.name}</Link></li>
                ))}
              </ul>
            </div>
          )}
          {e.researches.length > 0 && (
            <div>
              <H2>{t("researches")}</H2>
              <ul className="space-y-2 text-sm">{e.researches.map((r, i) => <li key={i} className="flex gap-2.5"><span aria-hidden className="mt-2 size-2 shrink-0 bg-(--c)" />{tx(r, lang)}</li>)}</ul>
            </div>
          )}
        </section>
      )}

      <section>
        <H2>{t("opinionsTitle")}</H2>
        <ul className="space-y-3">
          {e.opinions.map((op, i) => (
            <li key={i} className="border border-border bg-card px-4 py-3">
              <p className="mb-1 flex flex-wrap items-center gap-2 text-xs">
                <span className="rounded-full border border-border px-2.5 py-0.5 font-semibold text-foreground">{sourceLabel(op.by, lang)}</span>
                <VersionBadge ver={op.v} />
              </p>
              <p className="text-sm">{lang === "en" ? op.en : op.fr}</p>
            </li>
          ))}
        </ul>
      </section>

      <p className="text-xs text-muted-foreground">
        {t("versionLabel")} : {e.ver === "beta" ? t("verBeta") : t("ver105")} · {t("updated", { date })} · {t("gap")}
      </p>
    </div>
  );
}
