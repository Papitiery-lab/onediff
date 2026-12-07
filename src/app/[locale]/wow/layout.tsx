import { HomeDecor } from "@/components/common/home-decor";
import { WowSubnav } from "@/games/wow/components/subnav";

export default function WowLayout({ children }: LayoutProps<"/[locale]/wow">) {
  return (
    <>
      <HomeDecor sides />
      <WowSubnav />
      {children}
    </>
  );
}
