import { getTranslations } from "next-intl/server";
import { PageSources } from "@/components/common/page-sources";
import { PULSE } from "@/games/sc2/pulse/client";

const link = (href: string) =>
  function Link(chunks: React.ReactNode) {
    return (
      <a className="underline underline-offset-2" href={href}>
        {chunks}
      </a>
    );
  };

/**
 * Where the StarCraft II data comes from. SC2 Pulse asks to be credited with a link (non-commercial use):
 * it stays visible in the footer summary, like Liquipedia's CC BY-SA.
 */
export async function Sc2Sources({ pulse = false, techtree = false, liquipedia = false }: { pulse?: boolean; techtree?: boolean; liquipedia?: boolean }) {
  const t = await getTranslations("Sc2");
  const summary = [
    pulse && (
      <a key="p" className="underline underline-offset-2" href={PULSE}>
        SC2 Pulse
      </a>
    ),
    liquipedia && (
      <span key="l">
        <a className="underline underline-offset-2" href="https://liquipedia.net/starcraft2">
          Liquipedia
        </a>
        ,{" "}
        <a className="underline underline-offset-2" href="https://creativecommons.org/licenses/by-sa/3.0/">
          CC BY-SA
        </a>
      </span>
    ),
  ].filter(Boolean);
  return (
    <PageSources summary={summary.length ? <>{summary.map((s, i) => [i > 0 && " · ", s])}</> : undefined}>
      {[pulse && t.rich("sourcesPulse", { link: link(PULSE) }), techtree && t("sourcesTechtree"), liquipedia && t("sourcesLiquipedia")]
        .filter(Boolean)
        .map((s, i) => (
          <span key={i} className="block">
            {s}
          </span>
        ))}
    </PageSources>
  );
}
