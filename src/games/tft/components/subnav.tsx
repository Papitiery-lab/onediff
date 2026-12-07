import { useTranslations } from "next-intl";
import { GameTabs } from "@/components/common/game-tabs";
import { localizeNav } from "@/components/common/game-nav";
import { TFT_NAV } from "@/games/tft/nav";

export function TftSubnav() {
  const t = useTranslations("Nav");
  return <GameTabs nav={localizeNav(TFT_NAV, t)} />;
}
