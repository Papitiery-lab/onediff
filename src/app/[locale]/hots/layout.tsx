import { HomeDecor } from "@/components/common/home-decor";
import { HotsSubnav } from "@/games/hots/components/subnav";

export default function HotsLayout({ children }: LayoutProps<"/[locale]/hots">) {
  return (
    <>
      <HomeDecor sides />
      <HotsSubnav />
      {children}
    </>
  );
}
