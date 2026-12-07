import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { seoMetadata } from "@/core/site/seo";
import { num, type Lang } from "@/i18n/format";
import { RaceMark } from "@/games/sc2/components/marks";
import { EntryIcon } from "@/games/sc2/components/entry-icon";
import { Sc2Sources } from "@/games/sc2/components/sources";
import { dps, entryName, sc2Entry, SC2_ENTRIES } from "@/games/sc2/data/units";

export function generateStaticParams() {
  return SC2_ENTRIES.map((e) => ({ id: e.id }));
}

export async function generateMetadata({ params }: PageProps<"/[locale]/sc2/encyclopedie/[id]">) {
  const { id } = await params;
  const [t, locale] = await Promise.all([getTranslations("Sc2"), getLocale()]);
  const e = sc2Entry(id);
  const name = e ? entryName(e, locale as Lang) : t("encyclopediaTitle");
  return seoMetadata({ path: `/sc2/encyclopedie/${id}`, locale, title: `${name} · StarCraft II`, description: t("baseValues"), noindex: !e });
}

function Stat({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="rounded-lg border border-border bg-card px-3.5 py-2.5">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="font-mono text-lg font-semibold tabular-nums">{value}</dd>
    </div>
  );
}

export default async function Sc2EntryPage({ params }: PageProps<"/[locale]/sc2/encyclopedie/[id]">) {
  const { id } = await params;
  const e = sc2Entry(id);
  if (!e) notFound();
  const [t, lang] = await Promise.all([getTranslations("Sc2"), getLocale() as Promise<Lang>]);
  const name = entryName(e, lang);
  const other = lang === "en" ? e.fr : e.en;
  const attr = (a: string) => (t.has(`attrs.${a}` as never) ? t(`attrs.${a}` as never) : a);
  const n = (v: number, digits = 0) => num(v, lang, digits);
  return (
    <div className="space-y-8">
      <Link
        href={e.race === "terran" ? "/sc2/encyclopedie" : `/sc2/encyclopedie?race=${e.race}`}
        className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden /> {t("backToRace", { race: t(`races.${e.race}`) })}
      </Link>
      <header className="flex items-center gap-4">
        <EntryIcon entry={e} name={name} className="size-20 text-base" />
        <div>
          <h1 className="flex items-center gap-3 text-4xl font-semibold tracking-tight">
            {name} <RaceMark race={e.race} label={t(`races.${e.race}`)} />
          </h1>
          <p className="text-sm text-muted-foreground">
            {[other !== name ? other : null, t(e.kind), e.flying ? t("flying") : null, ...e.attributes.map(attr)]
              .filter(Boolean)
              .join(" · ")}
          </p>
        </div>
      </header>

      <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat label={t("minerals")} value={n(e.minerals)} />
        <Stat label={t("gas")} value={n(e.gas)} />
        <Stat label={t("time")} value={e.time > 0 ? t("seconds", { n: e.time }) : "–"} />
        <Stat label={t("supply")} value={e.supply < 0 ? t("providesSupply", { n: n(-e.supply) }) : n(e.supply, e.supply % 1 ? 1 : 0)} />
        <Stat label={t("health")} value={n(e.health)} />
        {e.shield > 0 && <Stat label={t("shield")} value={n(e.shield)} />}
        <Stat label={t("armor")} value={n(e.armor)} />
        {e.speed !== null && <Stat label={t("speed")} value={n(e.speed, 2)} />}
        {e.sight !== null && <Stat label={t("sight")} value={n(e.sight)} />}
      </dl>

      <section className="space-y-3">
        <h2 className="text-2xl font-bold tracking-tight">{t("weapons")}</h2>
        {e.weapons.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("noWeapon")}</p>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2">
            {e.weapons.map((w, i) => (
              <li key={i} className="space-y-2 rounded-xl border border-border bg-card p-4">
                <p className="font-semibold">{t(`targets.${w.target}`)}</p>
                <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
                  <dt className="text-muted-foreground">{t("damage")}</dt>
                  <dd className="text-right font-mono tabular-nums">
                    {n(w.damage)}
                    {w.attacks > 1 && ` × ${w.attacks}`}
                  </dd>
                  <dt className="text-muted-foreground">{t("dps")}</dt>
                  <dd className="text-right font-mono tabular-nums">{n(dps(w), 1)}</dd>
                  <dt className="text-muted-foreground">{t("range")}</dt>
                  <dd className="text-right font-mono tabular-nums">{n(w.range, w.range < 1 ? 1 : 0)}</dd>
                  <dt className="text-muted-foreground">{t("cooldown")}</dt>
                  <dd className="text-right font-mono tabular-nums">{t("seconds", { n: n(w.cooldown, 2) })}</dd>
                </dl>
                {w.bonuses.length > 0 && (
                  <p className="flex flex-wrap gap-1.5 pt-1">
                    {w.bonuses.map((b) => (
                      <span key={b.against} className="rounded-full bg-brand/15 px-2.5 py-0.5 text-xs font-medium text-brand-text">
                        {t("bonusVs", { n: n(b.damage), attr: attr(b.against) })}
                      </span>
                    ))}
                  </p>
                )}
              </li>
            ))}
          </ul>
        )}
        <p className="text-xs text-muted-foreground">{t("baseValues")}</p>
      </section>
      <Sc2Sources techtree />
    </div>
  );
}
