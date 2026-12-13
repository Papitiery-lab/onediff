import { HomeOnlyDecor } from "@/components/common/page-backdrop";
import { Dow4Subnav } from "@/games/dow4/components/subnav";

export default function Dow4Layout({ children }: LayoutProps<"/[locale]/dow4">) {
  return (
    <>
      <HomeOnlyDecor />
      <Dow4Subnav />
      {children}
    </>
  );
}
