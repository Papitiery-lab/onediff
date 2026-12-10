import { getLocale, getTranslations } from "next-intl/server";
import type { Lang } from "@/i18n/format";
import { summarize, type RankSnapshot } from "../players/history";
import { RankEmblem } from "./rank-emblem";

const APEX = new Set(["MASTER", "GRANDMASTER", "CHALLENGER"]);

/** Ranks of the past months and the best rank reached, built from the daily snapshots of 1DIFF (shared by LoL and TFT). */
export async function RankHistory({ rows, queues }: { rows: RankSnapshot[]; queues: { id: string; label: string }[] }) {
  const [t, lang] = await Promise.all([getTranslations("LolProfile"), getLocale() as Promise<Lang>]);
  const name = (r: RankSnapshot) => `${t(`tier${r.tier}` as "tierGOLD")}${APEX.has(r.tier) ? "" : ` ${r.division}`} · ${t("lp", { n: r.lp })}`;
  const blocks = queues.map((q) => ({ q, s: summarize(rows, q.id) })).filter((b) => b.s.peak);
  return (
    <section className="space-y-3">
      <h2 className="text-lg font-semibold">{t("history")}</h2>
      {blocks.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t("historyEmpty")}</p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {blocks.map(({ q, s }) => (
            <div key={q.id} className="space-y-2 rounded-xl border border-border bg-card p-4">
              <p className="text-xs text-muted-foreground">{q.label}</p>
              <p className="flex items-center gap-2 text-sm">
                <RankEmblem tier={s.peak!.tier} size={32} />
                <span>
                  {t("peak")} <span className="score">{name(s.peak!)}</span>
                </span>
              </p>
              <ul className="space-y-1 text-sm">
                {s.months.slice(0, 12).map((r) => (
                  <li key={r.day} className="flex items-center gap-2">
                    <RankEmblem tier={r.tier} size={20} />
                    <span className="min-w-0 flex-1 truncate">{name(r)}</span>
                    <span className="shrink-0 text-xs text-muted-foreground">{new Date(r.day).toLocaleDateString(lang === "fr" ? "fr-FR" : "en-GB", { month: "short", year: "numeric" })}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
      <p className="text-xs text-muted-foreground">{t("historyNote")}</p>
    </section>
  );
}
