import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { autoSeo } from "@/core/site/seo";
import { ForeverRaid } from "@/games/wow/components/forever-raid";

export async function generateMetadata() {
  return autoSeo("/wow/forever/meta/raid", (await getTranslations("WowRaid"))("title"));
}

export default async function Page(props: PageProps<"/[locale]/wow/forever/meta/raid">) {
  const t = await getTranslations("WowRaid");
  return (
    <div className="space-y-5">
      <header className="space-y-1">
        <h1 className="text-3xl font-semibold tracking-tight">{t("title")}</h1>
        <p className="max-w-prose text-muted-foreground">{t("intro")}</p>
      </header>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-muted/60" />}>
        <ForeverRaid searchParams={props.searchParams} />
      </Suspense>
    </div>
  );
}
