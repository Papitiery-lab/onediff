import { getTranslations } from "next-intl/server";
import { HomeOnlyDecor } from "@/components/common/page-backdrop";
import { DofusSubnav } from "@/games/dofus/components/subnav";

export default async function DofusLayout({ children }: LayoutProps<"/[locale]/dofus">) {
  const t = await getTranslations("Dofus");
  return (
    <>
      <HomeOnlyDecor />
      <DofusSubnav />
      {children}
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
