import { getTranslations } from "next-intl/server";
import { ChevronDown } from "lucide-react";
import { CivSlugFlag } from "./civ-flag";
import { civLabel } from "@/games/aoe4/aoe4world/labels";
import type { Record2, TwentyReport, WinningHabit } from "@/games/aoe4/gamification/twenty-report";
import type { Lang } from "@/i18n/format";

const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s) % 60).padStart(2, "0")}`;
const value = (h: WinningHabit, v: number) => (h.unit === "time" ? clock(v) : h.unit === "%" ? `${v} %` : String(v));

function Cell({ r }: { r: Record2 }) {
  const n = r.wins + r.losses;
  if (!n) return <td className="px-2 py-1.5 text-center text-muted-foreground">·</td>;
  const tone = r.wins > r.losses ? "bg-success/15 text-success" : r.losses > r.wins ? "bg-danger/15 text-danger" : "";
  return (
    <td className="px-1 py-1">
      <span className={`block whitespace-nowrap rounded px-1.5 py-0.5 text-center tabular-nums ${tone}`}>
        {r.wins}–{r.losses}
      </span>
    </td>
  );
}

/**
 * « Tes 20 dernières parties » in Ma progression (Martin, 18/12): closed by default (one line with the headline),
 * then what your wins have that your losses don't, and your record by civilization and game length.
 */
export async function TwentyReportCard({ r, lang }: { r: TwentyReport; lang: Lang }) {
  const t = await getTranslations("Aoe4Progress.report");
  if (r.games < 6) return null;
  const diff = r.rating.recent !== null && r.rating.before !== null ? r.rating.recent - r.rating.before : null;
  return (
    <details id="bilan-20" className="group scroll-mt-24 rounded-xl border border-border bg-card">
      <summary className="flex min-h-11 cursor-pointer list-none flex-wrap items-center gap-x-3 gap-y-1 px-4 py-3 [&::-webkit-details-marker]:hidden">
        <span className="text-base font-semibold">{t("title", { n: r.games })}</span>
        <span className="text-sm tabular-nums text-muted-foreground">
          {t("record", { wins: r.wins, losses: r.losses })}
          {r.rating.recent !== null && <> · {t("rating", { rating: r.rating.recent })}</>}
          {diff ? <span className={diff > 0 ? "text-success" : "text-danger"}> ({diff > 0 ? "▲" : "▼"}{Math.abs(diff)})</span> : null}
        </span>
        <ChevronDown className="ml-auto size-4 text-muted-foreground transition-transform group-open:rotate-180" aria-hidden />
      </summary>
      <div className="grid gap-5 border-t border-border p-4 md:grid-cols-2">
        <section className="space-y-2">
          <h3 className="text-sm font-semibold">{t("winsTitle")}</h3>
          {r.habits.length ? (
            <ul className="space-y-2 text-sm">
              {r.habits.map((h) => (
                <li key={h.key} className="rounded-lg border border-border px-3 py-2">
                  <p className="font-medium">{t(`habit.${h.key}`)}</p>
                  <p className="mt-0.5 tabular-nums text-muted-foreground">
                    <span className="text-success">{t("inWins", { v: value(h, h.wins) })}</span> · <span className="text-danger">{t("inLosses", { v: value(h, h.losses) })}</span>
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">{t("noHabit")}</p>
          )}
        </section>
        <section className="space-y-2">
          <h3 className="text-sm font-semibold">{t("whereTitle")}</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="text-muted-foreground">
                <tr>
                  <th className="py-1 text-left font-normal">{t("civ")}</th>
                  <th className="whitespace-nowrap px-1 py-1 font-normal">{t("short")}</th>
                  <th className="whitespace-nowrap px-1 py-1 font-normal">{t("mid")}</th>
                  <th className="whitespace-nowrap px-1 py-1 font-normal">{t("long")}</th>
                  <th className="whitespace-nowrap px-1 py-1 font-normal">{t("total")}</th>
                </tr>
              </thead>
              <tbody>
                {r.civs.map((c) => (
                  <tr key={c.civ} className="border-t border-border">
                    <td className="max-w-[8rem] py-1 pr-2">
                      <span className="flex min-w-0 items-center gap-1.5">
                        <CivSlugFlag civ={c.civ} lang={lang} />
                        <span className="truncate">{civLabel(c.civ, lang)}</span>
                      </span>
                    </td>
                    <Cell r={c.byLength.short} />
                    <Cell r={c.byLength.mid} />
                    <Cell r={c.byLength.long} />
                    <Cell r={c.total} />
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-muted-foreground">{t("whereNote")}</p>
        </section>
      </div>
    </details>
  );
}
