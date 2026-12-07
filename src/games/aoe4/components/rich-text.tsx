import { PageSources } from "@/components/common/page-sources";
import { Fragment } from "react";
import { parseRichText } from "@/games/aoe4/aoe4guides/rich-text";
import { resolve } from "@/games/aoe4/data/names";
import { useTranslations } from "next-intl";

/** French name of a game icon when the names dictionary knows it ("Villager" → "Villageois"). */
const frAlt = (alt: string) => resolve(alt.trim().toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, ""))?.fr ?? alt;

/** Renders an aoe4guides step description safely (text, line breaks, game icons). */
export function RichText({ html }: { html?: string }) {
  return (
    <>
      {parseRichText(html).map((t, i) =>
        t.kind === "text" ? (
          <Fragment key={i}>{t.text}</Fragment>
        ) : t.kind === "br" ? (
          <br key={i} />
        ) : (
          // Small game icons served by aoe4guides; next/image would add nothing at 24 px.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={i}
            src={t.src}
            alt={frAlt(t.alt)}
            title={frAlt(t.alt)}
            width={24}
            height={24}
            loading="lazy"
            className="mx-0.5 inline-block size-6 align-middle"
          />
        ),
      )}
    </>
  );
}

/** Credit for a build order, shown in the footer's "Sources" panel rather than in the page. */
export function SourceCredit({ href = "https://aoe4guides.com", label = "aoe4guides.com" }: { href?: string; label?: string }) {
  const t = useTranslations("Aoe4RichText");
  return (
    <PageSources>
      {t("buildOrder")}{" "}
      <a href={href} className="underline underline-offset-2">
        {label}
      </a>
      {t("writtenByTheCommunity")}</PageSources>
  );
}
