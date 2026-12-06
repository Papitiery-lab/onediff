import { useTranslations } from "next-intl";
import { GameTabs } from "@/components/common/game-tabs";
import { localizeNav } from "@/components/common/game-nav";
import { AOE4_NAV } from "@/games/aoe4/nav";

export { AOE4_NAV };

export function Aoe4Subnav() {
  const t = useTranslations("Nav");
  return <GameTabs nav={localizeNav(AOE4_NAV, t)} />;
}
