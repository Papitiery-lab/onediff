import { getLocale } from "next-intl/server";
import { seoMetadata } from "@/core/site/seo";
import { DOFUS_LISTED } from "@/core/site/features";

/** Metadata of a Dofus page: out of search engines while the section is not listed (DOFUS_LISTED). */
export async function dofusSeo(path: string, title: string, description: string) {
  const locale = await getLocale();
  return seoMetadata({ path, locale, title, description, noindex: !DOFUS_LISTED });
}
