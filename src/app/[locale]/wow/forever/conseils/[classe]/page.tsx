import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { classFromSlug } from "@/games/wow/classes";
import { SavoirClass } from "@/games/wow/components/savoir-pages";

export async function generateMetadata({ params }: PageProps<"/[locale]/wow/forever/conseils/[classe]">) {
  const { classe } = await params;
  const t = await getTranslations("WowAdvice");
  return { title: `${classFromSlug(classe) ?? t("generalTitle")} · ${t("foreverTitle")}` };
}

async function Body({ params, searchParams }: { params: Promise<{ classe: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const [{ classe }, sp] = await Promise.all([params, searchParams]);
  return <SavoirClass version="forever" slug={classe} spec={typeof sp.spec === "string" ? sp.spec : undefined} sujet={typeof sp.sujet === "string" ? sp.sujet : undefined} />;
}

export default function Page(props: PageProps<"/[locale]/wow/forever/conseils/[classe]">) {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-muted/60" />}>
      <Body params={props.params} searchParams={props.searchParams} />
    </Suspense>
  );
}
