import { getTranslations } from "next-intl/server";
import { autoSeo } from "@/core/site/seo";
import { WowPatchPage } from "@/games/wow/components/patch-notes";

export async function generateMetadata() {
  return autoSeo("/wow/forever/patchs", (await getTranslations("WowPatches"))("titleForever"));
}

export default function Page({ searchParams }: { searchParams: Promise<{ patch?: string; jour?: string }> }) {
  return <WowPatchPage game="forever" path="/wow/forever/patchs" searchParams={searchParams} />;
}
