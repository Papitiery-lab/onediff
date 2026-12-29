import { Suspense, type ReactNode } from "react";
import { getTranslations } from "next-intl/server";
import { currentUser } from "@/core/account/current";
import { hasDatabase } from "@/core/db";
import { Link } from "@/i18n/navigation";
import { HomeOnlyDecor } from "@/components/common/page-backdrop";
import { DofusSubnav } from "@/games/dofus/components/subnav";

/**
 * The proxy only checks that a session cookie exists; here the session itself is verified on the server, so a made-up cookie
 * does not open Dofus. Nothing of the page is rendered for a visitor without a valid account. (Without a database, as in local
 * development, there is nothing to verify against and the section stays open.)
 */
async function Gate({ children }: { children: ReactNode }) {
  if (hasDatabase() && !(await currentUser().catch(() => null))) {
    const t = await getTranslations("Dofus");
    return (
      <div className="mx-auto max-w-xl space-y-4 py-16 text-center">
        <h1 className="text-2xl font-bold">{t("gateTitle")}</h1>
        <p className="text-muted-foreground">{t("gateText")}</p>
        <Link href="/compte" className="btn-press inline-flex h-12 items-center bg-brand px-6 font-bold text-on-brand">
          {t("gateCta")}
        </Link>
      </div>
    );
  }
  return <>{children}</>;
}

export default async function DofusLayout({ children }: LayoutProps<"/[locale]/dofus">) {
  const t = await getTranslations("Dofus");
  return (
    <>
      <HomeOnlyDecor />
      <DofusSubnav />
      <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-card" />}>
        <Gate>{children}</Gate>
      </Suspense>
      <p className="mt-12 border-t border-border pt-4 text-xs text-muted-foreground">{t.rich("unofficialShort", {
          dd: (c) => (
            <a href="https://docs.dofusdu.de" className="underline" target="_blank" rel="noopener noreferrer">
              {c}
            </a>
          ),
          db: (c) => (
            <a href="https://dofusdb.fr" className="underline" target="_blank" rel="noopener noreferrer">
              {c}
            </a>
          ),
        })}</p>
    </>
  );
}
