import { pick } from "@/i18n/format";
import type { ReferenceStep } from "@/games/aoe4/analysis/build-compare";
import { StepTile, type FaceStep } from "@/games/aoe4/components/builds-face-to-face";
import { RichText } from "@/games/aoe4/components/rich-text";
import { cn } from "@/lib/utils";
import { useLocale, useTranslations } from "next-intl";

export type SideBySideData = {
  /** The build order really played, as pictures (units grouped by kind). */
  played: FaceStep[];
  /** The reference build's steps, each with a time (estimated when the author gave none). */
  reference: ReferenceStep[];
  /** When each of the player's villagers came out, sorted. */
  villagers: number[];
  /** Last second shown. */
  end: number;
};

const SLICE = 30;
const clock = (t: number) => `${Math.floor(t / 60)}:${String(Math.round(t % 60)).padStart(2, "0")}`;

/**
 * The build order the player really played next to the reference build, by 30-second
 * slices: what was placed, researched and made on the left, what the build asks on the right,
 * with the villager count of each side at the end of the slice.
 */
export function BuildSideBySide({ data, playerLabel, buildLabel }: { data: SideBySideData; playerLabel: string; buildLabel: string }) {
  const tx = useTranslations("Aoe4BuildSide");
  const lang = useLocale();
  const { played, reference, villagers, end } = data;
  const slices = Array.from({ length: Math.floor(end / SLICE) + 1 }, (_, i) => i * SLICE).filter(
    (b) => played.some((s) => s.at >= b && s.at < b + SLICE) || reference.some((s) => s.t >= b && s.t < b + SLICE),
  );
  if (slices.length === 0) return null;
  const mineAt = (t: number) => villagers.filter((x) => x <= t).length;
  const refAt = (t: number) => reference.filter((s) => s.t <= t).at(-1)?.villagers ?? null;

  return (
    <div className="space-y-2">
      <h3 className="text-sm font-medium text-muted-foreground">{tx("thePlayedBuildAgainstThe")}</h3>
      <div className="relative max-h-[32rem] overflow-auto rounded-lg border border-border">
        <table className="w-full min-w-[36rem] table-fixed border-collapse text-sm">
          <thead className="sticky top-0 z-10 bg-card">
            <tr>
              <th className="w-14 border-b border-border px-2 py-2 text-left font-normal text-muted-foreground">{tx("time")}</th>
              <th className="border-b border-border px-2 py-2 text-left">{playerLabel}</th>
              <th className="border-b border-border px-2 py-2 text-left">{buildLabel}</th>
            </tr>
          </thead>
          <tbody>
            {slices.map((b) => {
              const mine = played.filter((s) => s.at >= b && s.at < b + SLICE);
              const ref = reference.filter((s) => s.t >= b && s.t < b + SLICE);
              const vMine = mineAt(b + SLICE - 1);
              const vRef = refAt(b + SLICE - 1);
              const diff = vRef === null ? 0 : vMine - vRef;
              return (
                <tr key={b} className="align-top odd:bg-muted/30">
                  <td className="px-2 py-1.5 tabular-nums text-muted-foreground">{clock(b)}</td>
                  <td className="px-2 py-1.5">
                    <div className="flex flex-wrap items-center gap-1">
                      {mine.map((s, k) => (
                        <StepTile key={k} step={s} />
                      ))}
                    </div>
                    <p className={cn("mt-1 font-mono text-xs tabular-nums", diff <= -2 ? "text-danger" : diff >= 2 ? "text-success" : "text-muted-foreground")}>
                      {vMine} {tx("vil")}</p>
                  </td>
                  <td className="px-2 py-1.5">
                    <ul className="space-y-1">
                      {ref.map((s, k) => (
                        <li key={k} className="leading-6">
                          <span className="mr-1.5 font-mono text-xs tabular-nums text-muted-foreground" title={s.estimated ? pick(lang, "Heure estimée d'après les villageois", "Time estimated from the villagers") : undefined}>
                            {s.estimated ? "≈" : ""}
                            {clock(s.t)}
                          </span>
                          <RichText html={s.description} />
                        </li>
                      ))}
                    </ul>
                    {vRef !== null && <p className="mt-1 font-mono text-xs tabular-nums text-muted-foreground">{vRef} {tx("vil")}</p>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-muted-foreground">
        {tx("onTheLeftEveryBuilding")}</p>
    </div>
  );
}
