import { Aoe4Subnav } from "@/games/aoe4/components/subnav";

export default function Aoe4Layout({ children }: LayoutProps<"/aoe4">) {
  return (
    <>
      <Aoe4Subnav />
      {children}
    </>
  );
}
