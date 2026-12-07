import { HomeDecor } from "@/components/common/home-decor";
import { TftSubnav } from "@/games/tft/components/subnav";

export default function TftLayout({ children }: LayoutProps<"/[locale]/tft">) {
  return (
    <>
      <HomeDecor sides />
      <TftSubnav />
      {children}
    </>
  );
}
