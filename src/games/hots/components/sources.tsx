import { getTranslations } from "next-intl/server";
import { PageSources } from "@/components/common/page-sources";

/** Where the data of the pages comes from, in the footer's "Sources" panel. */
export async function HotsSources({ liquipedia = false }: { liquipedia?: boolean }) {
  const t = await getTranslations("Hots");
  return (
    <PageSources
      summary={
        liquipedia ? (
          <a href="https://liquipedia.net/heroes" className="underline" target="_blank" rel="noopener noreferrer">
            Liquipedia (CC BY-SA 3.0)
          </a>
        ) : undefined
      }
    >
      {t("source")}
    </PageSources>
  );
}
