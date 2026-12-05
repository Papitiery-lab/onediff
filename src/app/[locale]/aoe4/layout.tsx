import { Aoe4Subnav } from "@/games/aoe4/components/subnav";

export default function Aoe4Layout({ children }: LayoutProps<"/[locale]/aoe4">) {
  return (
    <>
      <Aoe4Subnav />
      {children}
    </>
  );
}
