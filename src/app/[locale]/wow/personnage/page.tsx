import { Suspense } from "react";
import { getLocale, getTranslations } from "next-intl/server";
import { redirect } from "@/i18n/navigation";
import { EmptyState } from "@/components/common/empty-state";
import { CharacterSearch, WowSources } from "@/games/wow/components/wow-parts";
import { characterPath, foreverPath, isForeverUrl, isRegion, parseCharacter } from "@/games/wow/model";

export async function generateMetadata() {
  return { title: (await getTranslations("Wow"))("characterTitle") };
}

async function Search({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q : "";
  const r = typeof sp.region === "string" ? sp.region.toLowerCase() : "eu";
  if (q) {
    const c = parseCharacter(q, isRegion(r) ? r : "eu");
    if (c) redirect({ href: sp.version === "forever" || isForeverUrl(q) ? foreverPath(c) : characterPath(c), locale: await getLocale() });
  }
  const t = await getTranslations("Wow");
  return q ? <EmptyState>{t("badInput")}</EmptyState> : null;
}

export default async function Page({ searchParams }: PageProps<"/[locale]/wow/personnage">) {
  const t = await getTranslations("Wow");
  return (
    <section className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-4xl font-semibold tracking-tight">{t("characterTitle")}</h1>
        <p className="max-w-prose text-muted-foreground">{t("characterIntro")}</p>
      </header>
      <CharacterSearch />
      <Suspense fallback={null}>
        <Search searchParams={searchParams} />
      </Suspense>
      <WowSources />
    </section>
  );
}
