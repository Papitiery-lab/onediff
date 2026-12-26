import { getTranslations } from "next-intl/server";
import { ArrowRight } from "lucide-react";
import { GameHero } from "@/components/common/game-hero";
import { SectionTitle } from "@/components/common/section-title";
import { Link } from "@/i18n/navigation";
import { DofusSources } from "@/games/dofus/components/sources";
import { dofusSeo } from "@/games/dofus/seo";

export async function generateMetadata() {
  const t = await getTranslations("Dofus");
  return dofusSeo("/dofus", t("title"), t("homeSeo"));
}

const TILES = [
  ["/dofus/constructeur", "tileBuilder", "tileBuilderText"],
  ["/dofus/builds", "tileBuilds", "tileBuildsText"],
  ["/dofus/suivi", "tileTracker", "tileTrackerText"],
  ["/dofus/encyclopedie", "tileEnc", "tileEncText"],
  ["/dofus/videos", "tileVideos", "tileVideosText"],
] as const;

export default async function DofusHome() {
  const t = await getTranslations("Dofus");
  return (
    <div className="space-y-10">
      <GameHero game="/dofus" title={t("title")} lead={t("intro")}>
        <div className="flex flex-col items-stretch justify-center gap-3 sm:flex-row">
          <Link href="/dofus/constructeur" className="btn-press inline-flex h-12 items-center justify-center bg-brand px-6 font-bold text-on-brand">
            {t("startBuilder")}
          </Link>
          <Link href="/dofus/suivi" className="inline-flex h-12 items-center justify-center rounded-lg border border-border px-6 font-semibold hover:border-info/60">
            {t("startTracker")}
          </Link>
        </div>
      </GameHero>
      <SectionTitle>{t("homeSections")}</SectionTitle>
      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {TILES.map(([href, title, text]) => (
          <li key={href}>
            <Link href={href} className="group flex h-full flex-col gap-2 rounded-xl border border-border bg-gradient-to-b from-muted/60 to-card p-5 hover:border-brand/60">
              <span className="text-xl font-bold">{t(title)}</span>
              <span className="text-sm text-muted-foreground">{t(text)}</span>
              <span className="mt-auto inline-flex items-center gap-1 pt-2 text-sm font-medium text-brand-text">
                {t("open")} <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden />
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <p className="max-w-3xl rounded-xl border border-border bg-card p-4 text-sm text-muted-foreground">{t("unofficial")}</p>
      <DofusSources />
    </div>
  );
}
