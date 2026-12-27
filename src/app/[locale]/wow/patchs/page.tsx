import { getTranslations } from "next-intl/server";
import { autoSeo } from "@/core/site/seo";
import { WowPatchPage } from "@/games/wow/components/patch-notes";

export async function generateMetadata() {
  return autoSeo("/wow/patchs", (await getTranslations("WowPatches"))("title"));
}

export default function Page({ searchParams }: { searchParams: Promise<{ patch?: string; jour?: string }> }) {
  return <WowPatchPage game="retail" path="/wow/patchs" searchParams={searchParams} />;
}
