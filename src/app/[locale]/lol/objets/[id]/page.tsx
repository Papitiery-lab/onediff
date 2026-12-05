import { Link } from "@/i18n/navigation";
import { seoMetadata } from "@/core/site/seo";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { useTranslations } from "next-intl";
import { getLocale, getTranslations } from "next-intl/server";
import { getItems, type Item, type Lang } from "@/games/lol/data/ddragon";

function ItemLinks({ title, ids, byId }: { title: string; ids: string[]; byId: Map<string, Item> }) {
  const t = useTranslations("Lol");
  const items = ids.map((id) => byId.get(id)).filter((i): i is Item => !!i);
  if (!items.length) return null;
  return (
    <section className="space-y-2">
      <h2>{title}</h2>
      <ul className="flex flex-wrap gap-2">
        {items.map((i) => (
          <li key={i.id}>
            <Link href={`/lol/objets/${i.id}`} className="flex items-center gap-2 rounded-xl border border-border bg-card p-2 pr-3 text-sm hover:border-brand/60">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={i.icon} alt="" width={32} height={32} loading="lazy" className="size-8" />
              <span>{i.name}</span>
              <span className="text-xs tabular-nums text-res-gold">{t("goldShort", { n: i.price })}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export async function generateMetadata({ params }: PageProps<"/[locale]/lol/objets/[id]">) {
  const { id } = await params;
  const locale = await getLocale();
  const [t, items] = await Promise.all([getTranslations("Seo"), getItems(locale as Lang).catch(() => [])]);
  const item = items.find((i) => i.id === id);
  const path = `/lol/objets/${id}`;
  if (!item) return seoMetadata({ path, locale, title: t("lol.title"), description: t("lol.description"), noindex: true });
  return seoMetadata({ path, locale, title: t("lolItem.title", { name: item.name }), description: t("lolItem.description", { name: item.name }) });
}

async function Fiche({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const lang = (await getLocale()) as Lang;
  const t = await getTranslations("Lol");
  const items = await getItems(lang);
  const byId = new Map(items.map((i) => [i.id, i]));
  const item = byId.get(id);
  if (!item) notFound();

  return (
    <article className="space-y-6">
      <header className="space-y-3">
        <Link href={`/lol/objets${item.kind === "legendaires" ? "" : `?type=${item.kind}`}`} className="text-sm text-muted-foreground hover:text-foreground">
          ← {t(`kinds.${item.kind}`)}
        </Link>
        <div className="flex items-center gap-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={item.icon} alt="" width={64} height={64} className="size-16" />
          <div>
            <h1 className="text-3xl font-semibold tracking-tight">{item.name}</h1>
            <p className="text-sm text-muted-foreground">
              <span className="tabular-nums text-res-gold">{t("gold", { n: item.price })}</span> · {t(`kinds.${item.kind}`)}
            </p>
          </div>
        </div>
      </header>
      {item.plaintext && <p className="text-muted-foreground">{item.plaintext}</p>}
      <section className="max-w-2xl space-y-1 rounded-xl border border-border bg-card p-4 text-sm leading-relaxed">
        {item.text.map((l, i) => (
          <p key={i}>{l}</p>
        ))}
      </section>
      <ItemLinks title={t("recipe")} ids={item.from} byId={byId} />
      <ItemLinks title={t("buildsInto")} ids={item.into} byId={byId} />
    </article>
  );
}

export default async function ItemPage({ params }: PageProps<"/[locale]/lol/objets/[id]">) {
  const t = await getTranslations("Lol");
  return (
    <Suspense fallback={<p className="animate-pulse text-muted-foreground">{t("loading")}</p>}>
      <Fiche params={params} />
    </Suspense>
  );
}
