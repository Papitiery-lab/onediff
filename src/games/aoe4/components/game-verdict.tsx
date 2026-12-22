import { Link } from "@/i18n/navigation";
import { useLocale, useTranslations } from "next-intl";
import { pick } from "@/i18n/format";
import type { GameVerdict, Tone } from "@/games/aoe4/analysis/verdict";
import type { VillagerTimeline } from "@/games/aoe4/analysis/villagers";

const clock = (t: number) => `${Math.floor(t / 60)}:${String(Math.round(t % 60)).padStart(2, "0")}`;

const TONE: Record<Tone, string> = {
  even: "text-muted-foreground",
  ahead: "text-success",
  won: "text-success",
  behind: "text-mustard-text",
  lost: "text-danger",
};

/** "What made the difference", one short sentence per age, then the opponents' mistakes to use next time. */
export function VerdictView({ verdict }: { verdict: GameVerdict }) {
  const tx = useTranslations("Aoe4GameVerdict");
  const t = useTranslations("GameAnalysis");
  const solo = String(verdict.solo);
  return (
    <div className="shadow-stack mr-3 mb-3 rounded-xl border border-border bg-card px-5 pb-4 sm:px-6">
      {verdict.ages.map((a) => (
        <div
          key={a.age}
          className="grid gap-x-4 gap-y-1 border-t border-border py-3 first:border-t-0 sm:grid-cols-[6.5rem_7.5rem_minmax(0,1fr)] sm:items-baseline"
        >
          <span className="text-sm font-semibold">{a.age}</span>
          <span className={`text-sm font-semibold ${TONE[a.tone]}`}>{a.verdict}</span>
          {/* One sentence here; the timings and losses live in the Combats tab (UI/UX review 05/12). */}
          <span className="text-[15px]">
            {t(`ageFirst.${a.first}`, { solo })}, {t(`ageOutcome.${a.tone}`, { solo })}.
          </span>
        </div>
      ))}
      {verdict.exploit.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 border-t border-border pt-3.5">
          <span className="text-sm text-muted-foreground">{tx("toExploitNextTime")}</span>
          {/* Two at most in the summary (mockup 05/12); every one stays in the Joueurs tab. */}
          {verdict.exploit.slice(0, 2).map((e) => (
            <span key={e} className="inline-flex h-6 items-center rounded-md border border-teal/60 px-2 text-xs">
              {e}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

/** Every age with its timings, losses and score swing: the detail behind the summary's sentences. */
export function AgeDetails({ verdict, title }: { verdict: GameVerdict; title: string }) {
  return (
    <div className="rounded-xl border border-border bg-card px-4">
      <p className="pt-3 text-sm font-medium">{title}</p>
      {verdict.ages.map((a) => (
        <div key={a.age} className="grid gap-x-4 gap-y-1 border-t border-border py-3 first:border-t-0 sm:grid-cols-[8rem_minmax(0,1fr)] sm:items-baseline [&:nth-child(2)]:border-t-0">
          <span className="text-sm font-semibold">
            {a.age}
            <span className={`block font-normal ${TONE[a.tone]}`}>{a.verdict}</span>
          </span>
          <span className="text-sm leading-relaxed text-muted-foreground">{a.detail}</span>
        </div>
      ))}
    </div>
  );
}

const CELL: Record<string, string> = { on: "bg-teal", off: "bg-danger/70", after: "bg-border/60" };

export type VillagerRow = { profileId: number; name: string; civ: string; timeline: VillagerTimeline };

/** One strip per player: each cell is a slice of the game, coloured by villager production. */
export function VillagerStrips({ rows, viewer }: { rows: VillagerRow[]; viewer: number }) {
  const tx = useTranslations("Aoe4GameVerdict");
  const lang = useLocale();
  const cell = rows[0]?.timeline.cellSeconds ?? 20;
  return (
    <div className="space-y-3">
      <p className="max-w-[70ch] text-sm text-muted-foreground">
        {tx("eachBoxIs")}{" "}{cell} {tx("secondsTurquoiseVillagersComeOut")}</p>
      <div className="rounded-xl border border-border bg-card px-4">
        {rows.map((r) => {
          const t = r.timeline;
          return (
            <div
              key={r.profileId}
              className="grid gap-x-4 gap-y-2 border-t border-border py-3 first:border-t-0 sm:grid-cols-[9rem_minmax(0,1fr)_7.5rem] sm:items-center"
            >
              <span className="min-w-0">
                <Link href={`/aoe4/joueurs/${r.profileId}`} className={`block truncate hover:text-brand-text hover:underline ${r.profileId === viewer ? "font-semibold" : ""}`}>{r.name}</Link>
                <span className="block text-xs text-muted-foreground">{r.civ}</span>
              </span>
              <div className="min-w-0">
                <div aria-hidden="true" className="flex gap-px">
                  {t.cells.map((c, i) => (
                    <span key={i} className={`h-4 flex-1 ${CELL[c]}`} />
                  ))}
                </div>
                <p className="mt-1.5 text-xs text-muted-foreground">
                  {t.trained === 0
                    ? pick(lang, "Aucun villageois produit.", "No villager produced.")
                    : t.stops.length === 0
                      ? pick(lang, `Aucun arrêt jusqu'au dernier villageois (${clock(t.horizon)}).`, `No stop until the last villager (${clock(t.horizon)}).`)
                      : pick(lang, `${t.stops.length} arrêt${t.stops.length > 1 ? "s" : ""} · le plus long ${clock(t.longest!.to - t.longest!.from)} à partir de ${clock(t.longest!.from)}`, `${t.stops.length} stop${t.stops.length > 1 ? "s" : ""} · longest ${clock(t.longest!.to - t.longest!.from)} from ${clock(t.longest!.from)}`)}
                </p>
              </div>
              <div className="sm:text-right">
                <span className={`score text-xl tabular-nums ${t.missing > 0 ? "text-danger" : "text-success"}`}>
                  {t.missing > 0 ? `≈ ${t.missing}` : "0"}
                </span>
                <span className="ml-2 text-xs text-muted-foreground sm:ml-0 sm:block">
                  {tx("missingVillagers")}{t.missing > 0 && t.missingAt !== null ? ` ${pick(lang, "à", "at")} ${clock(t.missingAt)}` : ""}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
