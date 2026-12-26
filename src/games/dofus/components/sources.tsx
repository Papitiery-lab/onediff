import { getTranslations } from "next-intl/server";
import { PageSources } from "@/components/common/page-sources";
import { CATALOG } from "../catalog";

/** Where the data comes from, in the footer's "Sources" panel. */
export async function DofusSources() {
  const t = await getTranslations("Dofus");
  return <PageSources>{t("source", { version: CATALOG.meta.version, date: CATALOG.meta.at })}</PageSources>;
}
