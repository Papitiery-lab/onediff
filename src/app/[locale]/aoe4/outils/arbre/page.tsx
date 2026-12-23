import { pageTitle } from "@/i18n/page-title";
import { PageBand } from "@/components/common/page-band";
import { Suspense } from "react";
import { civLabel } from "@/games/aoe4/aoe4world/labels";
import { DATA_CIVS } from "@/games/aoe4/data/civs";
import { getTechTree } from "@/games/aoe4/tools/tech-tree";
import { TechTreeView } from "@/games/aoe4/components/tech-tree-view";
import { CivPicker } from "@/games/aoe4/components/civ-picker";
import { getTranslations, getLocale } from "next-intl/server";
import { useTranslations } from "next-intl";
import type { Lang } from "@/i18n/format";

export const generateMetadata = pageTitle("techTree", { path: "/aoe4/outils/arbre" });

type Search = { civ?: string };
const CIVS = Object.keys(DATA_CIVS).sort((a, b) => civLabel(DATA_CIVS[a]).localeCompare(civLabel(DATA_CIVS[b]), "fr"));

async function Tree({ searchParams }: { searchParams: Promise<Search> }) {
  const lang = (await getLocale()) as Lang;
  const t = await getTranslations("Aoe4TreeTool");
  const sp = await searchParams;
  const civ = sp.civ && sp.civ in DATA_CIVS ? sp.civ : "en";
  const tree = await getTechTree(civ);
  return (
    <>
      <CivPicker
        label={t("civilization")}
        choices={CIVS.map((c) => ({ key: c, slug: DATA_CIVS[c], label: civLabel(DATA_CIVS[c], lang), href: `/aoe4/outils/arbre?civ=${c}`, active: c === civ }))}
      />
      <TechTreeView key={civ} tree={tree} />
    </>
  );
}

export default function TechTreePage({ searchParams }: PageProps<"/[locale]/aoe4/outils/arbre">) {
  const t = useTranslations("Aoe4TreeTool");
  return (
    <section className="space-y-5">
      <PageBand tone="aoe4" title={t("technologyTree")} />
      <Suspense fallback={<p className="animate-pulse text-muted-foreground">{t("loadingTheTree")}</p>}>
        <Tree searchParams={searchParams as Promise<Search>} />
      </Suspense>
    </section>
  );
}
