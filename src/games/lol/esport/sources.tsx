import { getTranslations } from "next-intl/server";
import { PageSources } from "@/components/common/page-sources";

/** The credit Leaguepedia asks for (CC BY-SA), in the page footer. */
export async function LeaguepediaSources() {
  const t = await getTranslations("LolEsport");
  return (
    <PageSources
      summary={
        <>
          <a className="underline underline-offset-2" href="https://lol.fandom.com/">
            Leaguepedia
          </a>
          ,{" "}
          <a className="underline underline-offset-2" href="https://creativecommons.org/licenses/by-sa/3.0/">
            CC BY-SA
          </a>
          {" · "}
          <a className="underline underline-offset-2" href="https://pandascore.co/">
            PandaScore
          </a>
        </>
      }
    >
      {t("sources")}
    </PageSources>
  );
}
