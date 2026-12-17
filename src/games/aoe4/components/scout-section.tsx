import { getTranslations } from "next-intl/server";
import { digestOrNull } from "@/games/aoe4/aoe4world/digest-cache";
import type { Game } from "@/games/aoe4/aoe4world/types";
import { civLabel } from "@/games/aoe4/aoe4world/labels";
import { scoutReport } from "@/games/aoe4/analysis/scout";
import { tipsForCiv, tipView } from "@/games/aoe4/tips";
import { tipLabels } from "@/games/aoe4/tips/labels";
import { TipList } from "./tips-browser";
import { flagSrc } from "./civ-flag";
import { Link } from "@/i18n/navigation";
import type { Lang } from "@/i18n/format";

/**
 * « Fiche adversaire » on another player's profile (Martin, 17/12): their most played civilization
 * lately, the openings of their last games (the digests the games list already reads, so nothing
 * more is asked of aoe4world) and what to do against them, with the creators' tips for facing that civ.
 */
export async function ScoutSection({ id, recent, lang }: { id: number; recent: { g: Game; me?: { civilization: string } }[]; lang: Lang }) {
  const done = recent.filter(({ g }) => (g.duration ?? 0) >= 6 * 60).slice(0, 5);
  if (!done.length) return null;
  const [t, labels, digests] = await Promise.all([getTranslations("Aoe4Player"), tipLabels(lang), Promise.all(done.map(({ g }) => digestOrNull(id, g.game_id)))]);
  const report = scoutReport(digests.map((d) => d?.opening?.key), lang);
  const counts = new Map<string, number>();
  for (const { me } of recent) if (me?.civilization) counts.set(me.civilization, (counts.get(me.civilization) ?? 0) + 1);
  const civs = [...counts].sort((a, b) => b[1] - a[1]).slice(0, 3);
  const main = civs[0]?.[0];
  const tips = main ? tipsForCiv(main).faced.slice(0, 6).map((x) => tipView(x, lang)) : [];
  if (!civs.length && !report.openings.length) return null;
  return (
    <section data-reveal className="space-y-4 rounded-xl border border-border bg-card p-4">
      <h2 className="text-lg">{t("scoutTitle")}</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        {civs.length > 0 && (
          <div className="space-y-1.5">
            <p className="text-xs text-muted-foreground">{t("scoutCivs", { n: recent.length })}</p>
            <ul className="flex flex-wrap gap-x-4 gap-y-1.5 text-sm">
              {civs.map(([c, n]) => (
                <li key={c} className="flex items-center gap-1.5">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={flagSrc(c)} alt="" width={104} height={56} className="h-4 w-auto border border-border" />
                  <Link href={`/aoe4/encyclopedie/civilisations/${c}`} className="hover:text-brand-text">{civLabel(c, lang)}</Link>
                  <span className="tabular-nums text-muted-foreground">×{n}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
        {report.openings.length > 0 && (
          <div className="space-y-1.5">
            <p className="text-xs text-muted-foreground">{t("scoutOpenings", { n: report.read })}</p>
            <p className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
              {report.openings.map((o) => (
                <span key={o.key}>
                  {o.label} <span className="tabular-nums text-muted-foreground">×{o.count}</span>
                </span>
              ))}
            </p>
          </div>
        )}
      </div>
      {report.advice && (
        <p className="text-sm leading-relaxed">
          <span className="font-medium text-brand-text">{t("scoutHow")} </span>
          {report.advice}
        </p>
      )}
      {tips.length > 0 && main && (
        <div className="space-y-2">
          <p className="text-xs text-muted-foreground">{t("scoutTips", { civ: civLabel(main, lang) })}</p>
          <TipList tips={tips} labels={labels} shown={2} />
        </div>
      )}
    </section>
  );
}
