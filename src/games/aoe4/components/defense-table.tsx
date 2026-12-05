import { getLocale, getTranslations } from "next-intl/server";
import { DEFENSES, type PlayerDefenses } from "@/games/aoe4/analysis/defense";
import { cn } from "@/lib/utils";

const clock = (t: number) => `${Math.floor(t / 60)}:${String(Math.round(t % 60)).padStart(2, "0")}`;

/** Palisades, stone walls, towers and keeps of every player: how many, and the first one. */
export async function DefenseTable({ rows, viewer, myTeam }: { rows: PlayerDefenses[]; viewer: number; myTeam: number }) {
  const t = await getTranslations("GameAnalysis.defense");
  const lang = await getLocale();
  if (rows.every((r) => DEFENSES.every((k) => r.built[k].length === 0))) return <p className="text-sm text-muted-foreground">{t("none")}</p>;
  const sorted = [...rows].sort((a, b) => Number(b.team === myTeam) - Number(a.team === myTeam) || a.team - b.team);
  return (
    <div className="space-y-2">
      <div className="overflow-x-auto rounded-xl border border-border bg-card">
        <table className="w-full min-w-[36rem] text-sm">
          <thead>
            <tr className="border-b border-border text-left text-xs text-muted-foreground">
              <th className="px-3 py-2 font-medium">{t("player")}</th>
              {DEFENSES.map((k) => (
                <th key={k} className="px-3 py-2 text-right font-medium">
                  {t(`kind.${k}`)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {sorted.map((r) => (
              <tr key={r.profileId} className="border-t border-border/60">
                <td className="px-3 py-2">
                  <span className={cn(r.profileId === viewer && "font-medium text-brand-text")}>{r.name}</span>
                  <span className="block text-xs text-muted-foreground">{r.team === myTeam ? t("mine") : t("theirs")}</span>
                </td>
                {DEFENSES.map((k) => (
                  <td key={k} className="px-3 py-2 text-right tabular-nums">
                    {r.built[k].length ? (
                      <>
                        {r.built[k].length.toLocaleString(lang === "en" ? "en-GB" : "fr-FR")}
                        <span className="block text-xs text-muted-foreground">{t("first", { at: clock(r.built[k][0]) })}</span>
                      </>
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-muted-foreground">{t("note")}</p>
    </div>
  );
}
