import { getLocale, getTranslations } from "next-intl/server";
import { CreatorEntry } from "@/core/knowledge/creator-entry";
import { loadDungeonTips } from "@/games/wow/savoir";
import { getSeason } from "@/games/wow/raiderio";
import { tipNotes } from "@/games/wow/components/forever-tips-groups";
import { KINDS } from "@/games/wow/savoir";
import { seasonLabel } from "@/games/wow/season-label";

/** What creators say about each dungeon of the current Mythic+ season, one fold per dungeon (the one picked in the filter opens). */
export async function MplusDungeonTips({ picked }: { picked: string }) {
  const [t, locale, season, tips] = await Promise.all([getTranslations("WowAdvice"), getLocale(), getSeason(), loadDungeonTips()]);
  const lang = locale === "en" ? "en" : "fr";
  if (!season) return null;
  // Only the dungeons of the season in progress: a tip about a dungeon that left the pool stays out.
  const blocks = season.dungeons.map((d) => ({ d, rows: [...(tips.get(d.slug) ?? [])].sort((a, b) => KINDS.indexOf(a.k) - KINDS.indexOf(b.k)) })).filter((b) => b.rows.length > 0 && (lang === "fr" || b.rows.some((r) => r.te)));
  if (blocks.length === 0) return null;
  return (
    <section className="space-y-3" aria-labelledby="dg-tips">
      <div className="space-y-1">
        <h2 id="dg-tips" className="text-lg font-semibold">
          {t("dungeonTipsMplusTitle", { season: seasonLabel(season.name, lang) })}
        </h2>
        <p className="max-w-prose text-sm text-muted-foreground">{t("dungeonTipsMplusIntro")}</p>
      </div>
      {blocks.map(({ d, rows }) => (
        <details key={d.slug} open={picked === d.slug} className="rounded-xl border border-border bg-card/50 p-3">
          <summary className="flex min-h-11 cursor-pointer items-center gap-2 font-medium">
            {d.name} <span className="text-sm font-normal text-muted-foreground">{rows.filter((r) => lang === "fr" || r.te).length}</span>
          </summary>
          <ul className="mt-2.5 grid items-start gap-2.5 md:grid-cols-2">
            {rows
              .filter((r) => lang === "fr" || r.te)
              .map((r, i) => (
                <CreatorEntry key={`${r.v}-${i}`} e={{ kind: r.k, title: lang === "en" ? (r.te ?? r.t) : r.t, steps: lang === "en" ? (r.se ?? r.s) : r.s, text: lang === "en" ? r.e : r.f, video: r.v, uncertain: Boolean(r.u), test: Boolean(r.ptr), notes: tipNotes(r, lang, (k, v) => t(k, v), false) }} />
              ))}
          </ul>
        </details>
      ))}
    </section>
  );
}
