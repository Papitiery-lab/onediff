import { DOFUS_GALLERY } from "@/core/site/features";
import { getLocale, getTranslations } from "next-intl/server";
import { Bookmark, BookOpen, Clapperboard, HelpCircle, Images, Play, Swords, Target, Trophy, Wand2 } from "lucide-react";
import { GameHero } from "@/components/common/game-hero";
import { SectionTitle } from "@/components/common/section-title";
import { Link } from "@/i18n/navigation";
import { HomeLive } from "@/games/dofus/components/home-live";
import { CATALOG } from "@/games/dofus/catalog";
import { className } from "@/games/dofus/catalog-lite";
import { DofusSources } from "@/games/dofus/components/sources";
import { dofusSeo } from "@/games/dofus/seo";

export async function generateMetadata() {
  const t = await getTranslations("Dofus");
  return dofusSeo("/dofus", t("title"), t("homeSeo"));
}

const TILES = [
  ["/dofus/la-forge", "tileSolver", Wand2],
  ["/dofus/poutch", "tilePoutch", Target],
  ["/dofus/builds-videos", "videoBuildsTitle", Clapperboard],
  ["/dofus/galerie", "tileGallery", Images],
  ["/dofus/builds", "myBuilds", Bookmark],
  ["/dofus/quelle-classe", "tileMatch", HelpCircle],
  ["/dofus/encyclopedie", "tileEnc", BookOpen],
  ["/dofus/encyclopedie/classes", "encClasses", Swords],
  ["/dofus/esport", "tileEsport", Trophy],
  ["/dofus/videos", "tileVideos", Play],
] as const;

export default async function DofusHome() {
  const [t, lang] = await Promise.all([getTranslations("Dofus"), getLocale()]);
  const classes = CATALOG.classes.map((c) => ({ slug: c.s, name: className(c, lang === "en" ? "en" : "fr"), img: c.img }));
  return (
    <div className="space-y-8">
      <GameHero game="/dofus" title={t("title")} lead={t("intro")}>
        <div className="flex flex-col items-stretch justify-center gap-3 sm:flex-row">
          <Link href="/dofus/la-forge" className="btn-press inline-flex h-12 items-center justify-center bg-brand px-6 font-bold text-on-brand">
            {t("startBuilder")}
          </Link>
          <Link href="/dofus/suivi" className="inline-flex h-12 items-center justify-center rounded-lg border border-border px-6 font-semibold hover:border-info/60">
            {t("startTracker")}
          </Link>
        </div>
      </GameHero>
      <HomeLive classes={classes}>
      <SectionTitle>{t("explore")}</SectionTitle>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 max-sm:[&>li:last-child:nth-child(odd)]:col-span-2">
        {TILES.filter(([href]) => DOFUS_GALLERY || href !== "/dofus/galerie").map(([href, title, Icon]) => (
          <li key={href}>
            <Link href={href} className="flex h-full min-h-20 items-center gap-3 rounded-xl border border-border bg-gradient-to-b from-muted/60 to-card p-4 hover:border-brand/60">
              <Icon className="size-6 shrink-0 text-brand-text" aria-hidden />
              <span className="font-semibold leading-tight">{t(title)}</span>
            </Link>
          </li>
        ))}
      </ul>
      </HomeLive>
      <p className="max-w-3xl rounded-xl border border-border bg-card p-4 text-sm text-muted-foreground">{t("unofficial")}</p>
      <DofusSources />
    </div>
  );
}
