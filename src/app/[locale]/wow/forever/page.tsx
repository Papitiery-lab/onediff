import { OPEN } from "@/core/site/features";
import { getTranslations } from "next-intl/server";
import { HeroBackdrop } from "@/components/common/hero-backdrop";
import { Link } from "@/i18n/navigation";
import { CharacterSearch, WowSources } from "@/games/wow/components/wow-parts";

export async function generateMetadata() {
  return { title: (await getTranslations("Wow"))("foreverHomeTitle") };
}

export default async function Page() {
  const t = await getTranslations("Wow");
  return (
    <div className="space-y-8">
      <HeroBackdrop />
      <header className="space-y-2 text-center">
        <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">{t("foreverHomeTitle")}</h1>
        <p className="mx-auto max-w-2xl text-muted-foreground">{t("foreverHomeIntro")}</p>
      </header>
      <CharacterSearch forever />
      <section className="grid gap-3 sm:grid-cols-2">
        {[["foreverSoonPve", "/wow/forever/guides"], ["foreverSoonPvp", "/wow/forever/guides/pvp"]].map(([k, href]) => {
          const body = (
            <>
              <p className="font-semibold">{t(k as "foreverSoonPve")}</p>
              <p className="text-sm text-muted-foreground">{t("foreverSoonTitle")}</p>
            </>
          );
          return OPEN.wowForever ? (
            <Link key={k} href={href} className="rounded-xl border border-border bg-card p-4 transition hover:border-brand">
              {body}
            </Link>
          ) : (
            <div key={k} className="rounded-xl border border-dashed border-border bg-card/40 p-4 text-muted-foreground">
              {body}
            </div>
          );
        })}
      </section>
      <p className="text-sm text-muted-foreground">{t("foreverWarn")}</p>
      <WowSources />
    </div>
  );
}
