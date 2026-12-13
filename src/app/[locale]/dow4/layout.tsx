import { HomeDecor } from "@/components/common/home-decor";
import { Dow4Subnav } from "@/games/dow4/components/subnav";

export default function Dow4Layout({ children }: LayoutProps<"/[locale]/dow4">) {
  return (
    <>
      <HomeDecor sides />
      <Dow4Subnav />
      {children}
    </>
  );
}
