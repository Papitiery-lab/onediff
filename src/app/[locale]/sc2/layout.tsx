import { Sc2Subnav } from "@/games/sc2/components/subnav";

export default function Sc2Layout({ children }: LayoutProps<"/[locale]/sc2">) {
  return (
    <>
      <Sc2Subnav />
      {children}
    </>
  );
}
