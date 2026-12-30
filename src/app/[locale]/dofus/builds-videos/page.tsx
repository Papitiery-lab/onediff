import { Suspense } from "react";
import { getLocale, getTranslations } from "next-intl/server";
import { PageBand } from "@/components/common/page-band";
import { DofusSources } from "@/games/dofus/components/sources";
import { VideoBuildsUi, type VideoCard, type VideoClass } from "@/games/dofus/components/video-builds-ui";
import { CATALOG } from "@/games/dofus/catalog";
import { className, itemName } from "@/games/dofus/catalog-lite";
import { dofusSeo } from "@/games/dofus/seo";
import { SHOWN, upToDate, VIDEO_BUILDS } from "@/games/dofus/video-builds";

export async function generateMetadata() {
  const t = await getTranslations("Dofus");
  return dofusSeo("/dofus/builds-videos", t("videoBuildsTitle"), t("videoBuildsSeo"));
}

export default async function VideoBuildsPage() {
  const [t, locale] = await Promise.all([getTranslations("Dofus"), getLocale()]);
  const lang = locale === "en" ? "en" : "fr";
  const say = lang === "en" ? 1 : 0;
  const piece = (id: number) => { const it = CATALOG.itemById.get(id)!; return { id, name: itemName(it, lang), ic: it.ic }; };
  const cards: VideoCard[] = VIDEO_BUILDS.map((v) => ({
    build: v,
    ok: upToDate(v, CATALOG.meta.version),
    pieces: SHOWN.flatMap((slot) => {
      const id = v.slots[slot];
      const loose = v.loose?.[slot];
      return id ? [{ slot, ...piece(id) }] : loose ? [{ slot, id: 0, name: loose[say], ic: 0 }] : [];
    }),
    // Several pieces can stand in for the same one.
    swaps: [...new Set((v.swap ?? []).map(([s]) => s))].map((slot) => ({ without: piece(v.slots[slot]!).name, take: v.swap!.filter(([s]) => s === slot).map(([, id]) => piece(id)) })),
  }));
  const classes: VideoClass[] = CATALOG.classes
    .map((c) => ({ slug: c.s, name: className(c, lang), img: c.img, n: cards.filter((x) => x.build.cls === c.s).length }))
    .sort((a, b) => a.name.localeCompare(b.name, lang));
  return (
    <div className="space-y-6">
      <PageBand tone="dofus" title={t("videoBuildsTitle")} text={t("videoBuildsLead")} className="py-3 sm:py-4" />
      <Suspense>
        <VideoBuildsUi cards={cards} classes={classes} />
      </Suspense>
      <DofusSources />
    </div>
  );
}
