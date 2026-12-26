import { useTranslations } from "next-intl";
import { GameTabs } from "@/components/common/game-tabs";
import { completeNav, localizeNav } from "@/components/common/game-nav";
import { DOFUS_NAV } from "@/games/dofus/nav";

export function DofusSubnav() {
  const t = useTranslations("Nav");
  return <GameTabs nav={localizeNav(completeNav(DOFUS_NAV), t)} />;
}
