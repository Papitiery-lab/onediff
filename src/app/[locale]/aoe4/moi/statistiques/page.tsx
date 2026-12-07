import { localRedirect } from "@/i18n/local-redirect";
import { Suspense } from "react";
import { myProfiles } from "@/games/aoe4/my-profiles";
import { useTranslations } from "next-intl";

async function Go(): Promise<null> {
  const [id] = await myProfiles();
  return localRedirect(id ? `/aoe4/joueurs/${id}/statistiques` : "/compte");
}

/** "Moi" tab: opens the signed-in player's own statistiques page, or the account page to link one. */
export default function MyStats() {
  const t = useTranslations("Aoe4MyStats");
  return (
    <Suspense fallback={<p className="animate-pulse text-muted-foreground">{t("loading")}</p>}>
      <Go />
    </Suspense>
  );
}
