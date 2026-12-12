import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { seoMetadata } from "@/core/site/seo";
import { intlLocale, type Lang } from "@/i18n/format";
import { HeroSavoir } from "@/games/hots/components/savoir";
import { HotsSources } from "@/games/hots/components/sources";
import { HEROES, heroBySlug, heroPortrait, iconUrl, keyLabel, SUB_KEY, SUB_TEXT, type Ability, type Sub } from "@/games/hots/model";

export const generateStaticParams = () => HEROES.map((h) => ({ slug: h.slug }));

export async function generateMetadata({ params }: PageProps<"/[locale]/hots/heros/[slug]">) {
  const { slug } = await params;
  const hero = heroBySlug(slug);
  const [t, locale] = await Promise.all([getTranslations("Hots"), getLocale()]);
  if (!hero) return {};
  return seoMetadata({ path: `/hots/heros/${slug}`, locale, title: t("heroSeoTitle", { name: hero.name }), description: t("heroSeoText", { name: hero.name }) });
}

/** Game text keeps its line breaks and a few sentences are long: short paragraphs read better on a phone. */
const Text = ({ children }: { children: string }) => <p className="text-sm leading-relaxed text-muted-foreground">{children}</p>;

export default async function HeroPage({ params }: PageProps<"/[locale]/hots/heros/[slug]">) {
  const { slug } = await params;
  const hero = heroBySlug(slug);
  if (!hero) notFound();
  const [t, lang] = await Promise.all([getTranslations("Hots"), getLocale() as Promise<Lang>]);
  const sub = hero.sub as Sub;
  const date = new Date(`${hero.released}T12:00:00Z`).toLocaleDateString(intlLocale(lang), { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  const kindOrder = ["trait", "basic", "activable", "mount", "heroic", "subunit"];
  const abilities: Ability[] = [...hero.abilities].sort((a, b) => kindOrder.indexOf(a.kind) - kindOrder.indexOf(b.kind));
  return (
    <div className="space-y-10">
      <header className="flex items-center gap-4">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={heroPortrait(hero.slug)} alt="" width={92} height={92} className="size-20 rounded-xl bg-muted object-cover sm:size-24" />
        <div className="min-w-0">
          <p className="text-sm">
            <Link href="/hots/heros" className="text-muted-foreground hover:text-foreground">
              {t("heroesPageTitle")}
            </Link>
          </p>
          <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{hero.name}</h1>
          <p className="mt-1 flex flex-wrap gap-x-3 text-sm">
            <Link href={`/hots/heros?role=${encodeURIComponent(sub)}`} className={`font-semibold ${SUB_TEXT[sub]}`}>
              {t(`subs.${SUB_KEY[sub]}` as "subs.tank")}
            </Link>
            <span className="text-muted-foreground">{hero.melee ? t("melee") : t("ranged")}</span>
            <span className="text-muted-foreground">{t("released", { date })}</span>
          </p>
        </div>
      </header>

      <section className="space-y-3">
        <h2 className="text-2xl font-bold tracking-tight">{t("talentsTitle")}</h2>
        <p className="text-sm text-muted-foreground">{t("talentsHint")}</p>
        <div className="space-y-3">
          {hero.talents.map((tier) => (
            <div key={tier.level} className="rounded-xl border border-border bg-card p-3 sm:p-4">
              <p className="mb-2 text-xs font-semibold tracking-wide text-info-text uppercase">{t("level", { n: tier.level })}</p>
              <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                {tier.list.map((x) => (
                  <li key={x.name} className="min-w-0 rounded-lg bg-muted/40 p-3">
                    <p className="flex items-center gap-2 font-semibold">
                      {x.icon && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={iconUrl(x.icon)} alt="" width={40} height={40} loading="lazy" className="size-10 shrink-0 rounded-md bg-muted" />
                      )}
                      <span className="grid min-w-6 shrink-0 place-items-center rounded bg-brand/15 px-1 font-mono text-xs text-brand-text" title={x.key}>
                        {keyLabel(x.key)}
                      </span>
                      <span className="min-w-0 break-words">{x.name}</span>
                    </p>
                    <Text>{x.text}</Text>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-2xl font-bold tracking-tight">{t("abilitiesTitle")}</h2>
        <ul className="grid gap-3 md:grid-cols-2">
          {abilities.map((a) => (
            <li key={`${a.kind}-${a.name}`} className="min-w-0 rounded-xl border border-border bg-card p-4">
              <p className="flex flex-wrap items-center gap-x-2 font-semibold">
                {a.icon && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={iconUrl(a.icon)} alt="" width={40} height={40} loading="lazy" className="size-10 shrink-0 rounded-md bg-muted" />
                )}
                {a.key && <span className="rounded bg-brand/15 px-1.5 font-mono text-xs text-brand-text">{a.key}</span>}
                <span className="break-words">{a.name}</span>
                <span className="text-xs font-normal text-muted-foreground">{t(`kind.${a.kind}` as "kind.basic")}</span>
              </p>
              {(a.cd != null || a.mana != null) && (
                <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
                  {[a.cd != null && t("cooldown", { n: a.cd }), a.mana != null && t("mana", { n: a.mana })].filter(Boolean).join(" · ")}
                </p>
              )}
              <div className="mt-2">
                <Text>{a.text}</Text>
              </div>
            </li>
          ))}
        </ul>
      </section>
      <HeroSavoir slug={slug} />
      <HotsSources />
    </div>
  );
}
