import { Suspense } from "react";
import { Aoe4Subnav, SubnavLinks } from "@/games/aoe4/components/subnav";

export default function Aoe4Layout({ children }: LayoutProps<"/[locale]/aoe4">) {
  return (
    <>
      <div className="-mt-10 mb-8 mx-[calc(50%-50vw)]">
        <Suspense fallback={<SubnavLinks path="" />}>
          <Aoe4Subnav />
        </Suspense>
      </div>
      {children}
    </>
  );
}
