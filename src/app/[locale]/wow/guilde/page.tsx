import { Suspense } from "react";
import { autoSeo } from "@/core/site/seo";
import { getLocale, getTranslations } from "next-intl/server";
import { Link, redirect } from "@/i18n/navigation";
import { isRegion, WOW_REGIONS } from "@/games/wow/model";

export async function generateMetadata() {
  return autoSeo("/wow/guilde", (await getTranslations("Wow"))("guildSearch"));
}

const slug = (v: string) => v.toLowerCase().trim().replace(/['’]/g, "").replace(/\s+/g, "-");
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
const INPUT = "h-12 w-full rounded-[14px] border border-info bg-info-surface px-4 text-base placeholder:text-muted-foreground focus:outline-none";

async function Search({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const [sp, t, locale] = await Promise.all([searchParams, getTranslations("Wow"), getLocale()]);
  const region = one(sp.region) || "eu";
  const realm = slug(one(sp.realm));
  const name = one(sp.nom).trim();
  if (isRegion(region) && realm && name) redirect({ href: `/wow/guilde/${region}/${realm}/${encodeURIComponent(name)}`, locale });
  return (
    <form role="search" className="flex flex-col gap-2.5 sm:flex-row">
      <input name="nom" required autoComplete="off" aria-label={t("guildName")} placeholder={t("guildName")} className={INPUT} />
      <input name="realm" required autoComplete="off" aria-label={t("guildRealm")} placeholder={t("guildRealm")} className={INPUT} />
      <select name="region" defaultValue="eu" aria-label={t("region")} className="h-12 rounded-[14px] border border-border bg-card px-4 text-sm">
        {WOW_REGIONS.map((r) => (
          <option key={r} value={r}>
            {r.toUpperCase()}
          </option>
        ))}
      </select>
      <button className="btn-press h-12 shrink-0 bg-brand px-6 font-bold text-on-brand">{t("search")}</button>
    </form>
  );
}

export default async function Page(props: PageProps<"/[locale]/wow/guilde">) {
  const t = await getTranslations("Wow");
  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-3xl font-semibold tracking-tight">{t("guildSearch")}</h1>
        <p className="text-muted-foreground">{t("guildIntro")}</p>
      </header>
      <Suspense fallback={<div className="h-12 animate-pulse rounded-xl bg-muted/60" />}>
        <Search searchParams={props.searchParams} />
      </Suspense>
      <Link href="/wow/personnage" className="text-sm font-medium text-brand-text hover:underline">
        {t("characterTitle")}
      </Link>
    </div>
  );
}
