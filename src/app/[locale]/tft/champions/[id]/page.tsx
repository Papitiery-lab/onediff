/* eslint-disable @next/next/no-img-element -- Data Dragon art */
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { EmptyState } from "@/components/common/empty-state";
import { num, type Lang } from "@/i18n/format";
import { getTft } from "@/games/tft/data/ddragon";
import { TftSources, WikiNote } from "@/games/tft/components/tft-parts";

export async function generateMetadata({ params }: PageProps<"/[locale]/tft/champions/[id]">) {
  const { id } = await params;
  const data = await getTft((await getLocale()) as Lang);
  return { title: data?.champions.find((c) => c.id === id)?.name ?? "TFT" };
}

const STATS = ["hp", "mana", "initialMana", "armor", "magicResist", "damage", "attackSpeed", "range", "critChance"] as const;

async function Fiche({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [t, lang] = await Promise.all([getTranslations("Tft"), getLocale() as Promise<Lang>]);
  const data = await getTft(lang);
  if (!data) return <EmptyState>{t("unavailable")}</EmptyState>;
  const champ = data.champions.find((c) => c.id === id);
  if (!champ) notFound();
  const detail = data.details[champ.name];
  const unique = data.traits.find((x) => x.id === champ.uniqueTrait);
  const traitNames = detail?.traits ?? (unique ? [unique.name] : []);
  const traitOf = (name: string) => data.traits.find((x) => x.name === name);
  const same = data.champions.filter((c) => c.cost === champ.cost && c.id !== champ.id).slice(0, 8);
  return (
    <article className="space-y-8">
      <header className="space-y-3">
        <Link href="/tft/champions" className="text-sm text-muted-foreground hover:text-foreground">
          ← {t("champions")}
        </Link>
        <div className="relative overflow-hidden rounded-2xl border border-border bg-card">
          <img src={champ.splash} alt="" className="h-52 w-full object-cover object-top opacity-80 sm:h-64" />
          <div className="absolute inset-x-0 bottom-0 flex items-end gap-4 bg-gradient-to-t from-background/95 to-transparent p-5">
            <img src={champ.icon} alt="" width={72} height={72} className="size-[72px] rounded-xl border border-border" />
            <div>
              <h1 className="text-4xl font-semibold tracking-tight">{champ.name}</h1>
              <p className="text-sm text-muted-foreground">{champ.cost <= 5 ? t("cost", { n: champ.cost }) : t("special")}</p>
            </div>
          </div>
        </div>
      </header>

      <section className="space-y-2">
        <h2 className="text-xl font-bold tracking-tight">{t("championTraits")}</h2>
        {traitNames.length ? (
          <ul className="flex flex-wrap gap-2">
            {traitNames.map((n) => (
              <li key={n}>
                <Link href={traitOf(n) ? `/tft/traits/${traitOf(n)!.id}` : `/tft/traits?q=${encodeURIComponent(n)}`} className="flex items-center gap-2 rounded-xl border border-border bg-card p-2 pr-3 text-sm hover:border-brand/60">
                  {traitOf(n) && <img src={traitOf(n)!.icon} alt="" width={28} height={28} className="size-7" />}
                  {n}
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">{t("detailsSoon", { set: data.set ?? "" })}</p>
        )}
        <p className="max-w-prose text-sm text-muted-foreground">{t("traitsExplain")}</p>
      </section>

      {detail?.ability && (
        <section className="space-y-2">
          <h2 className="text-xl font-bold tracking-tight">{t("ability")}</h2>
          <div className="rounded-xl border border-border bg-card p-4">
            <p className="font-semibold">{detail.ability.name}</p>
            <p className="text-sm text-muted-foreground">{abilityText(detail.ability)}</p>
          </div>
        </section>
      )}

      {detail?.stats && (
        <section className="space-y-2">
          <h2 className="text-xl font-bold tracking-tight">{t("stats")}</h2>
          <dl className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
            {STATS.filter((k) => detail.stats![k] !== undefined).map((k) => (
              <div key={k} className="rounded-xl border border-border bg-card px-3 py-2">
                <dt className="text-xs text-muted-foreground">{t(`stat.${k}`)}</dt>
                <dd className="font-mono tabular-nums">{k === "critChance" ? `${Math.round((detail.stats![k] ?? 0) * 100)} %` : num(detail.stats![k]!, lang, k === "attackSpeed" ? 2 : 0)}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      {same.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-xl font-bold tracking-tight">{t("sameCost", { n: champ.cost })}</h2>
          <ul className="flex flex-wrap gap-2">
            {same.map((c) => (
              <li key={c.id}>
                <Link href={`/tft/champions/${c.id}`} className="block rounded-xl border border-transparent p-1 hover:border-brand/60" title={c.name}>
                  <img src={c.icon} alt={c.name} width={48} height={48} loading="lazy" className="size-12 rounded-lg" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      {data.detailsSource === "wiki" && lang !== "en" && <WikiNote />}
      <TftSources wiki={data.detailsSource === "wiki"} />
    </article>
  );
}

/** The ability text with the numbers of its first three star levels ("a / b / c"). */
function abilityText(a: { desc: string; variables: { name: string; value: (number | undefined)[] }[] }) {
  const vars = new Map(a.variables.map((v) => [v.name, v.value.filter((x) => x !== undefined).join(" / ")]));
  return a.desc
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/%i:\w+%/g, "")
    .replace(/@([\w.]+?)(?:\*\d+)?@/g, (_, n: string) => vars.get(n.replace(/^Modified/, "")) ?? vars.get(n) ?? "?")
    .replace(/<[^>]*>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export default function Page({ params }: PageProps<"/[locale]/tft/champions/[id]">) {
  return (
    <Suspense fallback={<p className="animate-pulse text-muted-foreground">…</p>}>
      <Fiche params={params} />
    </Suspense>
  );
}
