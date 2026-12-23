import { Suspense, type ReactNode } from "react";
import { connection } from "next/server";
import { SoonPage } from "@/components/common/soon-page";
import { OPEN } from "@/core/site/features";

/** Open when the server has the Warcraft Logs key (WCL_CLIENT_ID + WCL_CLIENT_SECRET), otherwise back to the guides home. Read at request time. */
async function Gate({ children }: { children: ReactNode }) {
  await connection();
  if (!OPEN.warcraftlogs) return <SoonPage page="wowBuilds" home="/wow/guides" homeLabel="WoW" />;
  return children;
}

export default function Layout({ children }: LayoutProps<"/[locale]/wow/guides/builds">) {
  return (
    <Suspense fallback={null}>
      <Gate>{children}</Gate>
    </Suspense>
  );
}
