import { getTranslations } from "next-intl/server";
import { FavoriteList } from "@/games/wow/components/favorites";
import { CharacterSearch, WowSources } from "@/games/wow/components/wow-parts";

export async function generateMetadata() {
  return { title: (await getTranslations("Wow"))("foreverGoSheet") };
}

export default async function Page() {
  const t = await getTranslations("Wow");
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-semibold tracking-tight">{t("foreverGoSheet")}</h1>
      <CharacterSearch forever />
      <FavoriteList only="/wow/forever/" />
      <WowSources />
    </div>
  );
}
