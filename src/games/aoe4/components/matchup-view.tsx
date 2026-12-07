import { CircleAlert, CircleCheck, Info, TriangleAlert } from "lucide-react";
import type { Fight, MatchupReport, Reading } from "@/games/aoe4/analysis/matchup";
import { ArmyChart } from "./army-chart";
import { useLocale, useTranslations } from "next-intl";
import { pick } from "@/i18n/format";

const clock = (t: number) => `${Math.floor(t / 60)}:${String(Math.round(t % 60)).padStart(2, "0")}`;

const TONE: Record<Reading["tone"], { icon: typeof Info; color: string; ring: string }> = {
  good: { icon: CircleCheck, color: "text-success", ring: "border-success/60" },
  risky: { icon: TriangleAlert, color: "text-mustard", ring: "border-mustard/70" },
  bad: { icon: CircleAlert, color: "text-danger", ring: "border-danger/60" },
  info: { icon: Info, color: "text-muted-foreground", ring: "border-border" },
};

const FIGHT = (lang: string): Record<Fight["kind"], string> => ({ raided: pick(lang, "Raid subi", "Raid suffered"), raiding: pick(lang, "Raid mené", "Raid led"), battle: pick(lang, "Combat", "Battle") });
const losses = (x: Fight["mine"], lang: string) =>
  [x.villagers && `${x.villagers} ${pick(lang, "vill.", "vill.")}`, x.units && `${x.units} ${pick(lang, "unités", "units")}`, x.buildings && `${x.buildings} ${pick(lang, "bât.", "bldg.")}`].filter(Boolean).join(", ") || pick(lang, "rien", "none");

/** Readings, one card each, coloured by how good the choice was. */
export function ReadingList({ readings }: { readings: Reading[] }) {
  if (readings.length === 0) return null;
  return (
    <ul className="space-y-3">
      {readings.map((r) => {
        const { icon: Icon, color, ring } = TONE[r.tone];
        return (
          <li key={r.title} className={`rounded-xl flex gap-3 border bg-card p-4 ${ring}`}>
            <Icon className={`mt-0.5 size-5 shrink-0 ${color}`} aria-hidden="true" />
            <div>
              <p className="font-medium">{r.title}</p>
              <p className="text-muted-foreground">{r.detail}</p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

/** Your opening against theirs, the reading of the match-up, armies over time and every fight. */
export function MatchupView({ report, solo }: { report: MatchupReport; solo: boolean }) {
  const tx = useTranslations("Aoe4MatchupView");
  const lang = useLocale();
  const f = report.me.facts;
  const ages = [
    f.feudalAt !== null && { at: f.feudalAt, label: pick(lang, "Féodal", "Feudal") },
    f.castleAt !== null && { at: f.castleAt, label: pick(lang, "Château", "Castle") },
    f.imperialAt !== null && { at: f.imperialAt, label: pick(lang, "Impérial", "Imperial") },
  ].filter((a): a is { at: number; label: string } => Boolean(a));

  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="font-pixel text-[11px] uppercase text-muted-foreground">{tx("you")}</p>
          <p className="mt-1 font-medium">
            {report.me.opening.label} <span className="tabular-nums text-muted-foreground">{report.me.opening.confidence} %</span>
          </p>
          <p className="text-xs text-muted-foreground">{report.me.opening.reason}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="font-pixel text-[11px] uppercase text-muted-foreground">{tx("opponent")}</p>
          <ul className="mt-1 space-y-1">
            {report.opponents.map((o) => (
              <li key={o.name}>
                <span className="font-medium">{o.name}</span> · {o.opening.label}{" "}
                <span className="tabular-nums text-muted-foreground">{o.opening.confidence} %</span>
                <span className="block text-xs text-muted-foreground">{o.opening.reason}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <ReadingList readings={report.readings} />

      <div className="rounded-xl border border-border bg-card p-4">
        <p className="mb-2 text-sm font-medium">{tx("militaryUnitsAlive")}</p>
        <ArmyChart
          points={report.armies}
          ages={ages}
          villagerDeaths={report.villagerDeaths}
          names={{ mine: solo ? pick(lang, "Toi", "You") : pick(lang, "Ton équipe", "Your team"), theirs: pick(lang, "En face", "Opponents") }}
        />
      </div>

      {report.fights.length > 0 && (
        <div className="overflow-x-auto rounded-xl border border-border bg-card">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left font-pixel text-[11px] uppercase text-muted-foreground">
                <th className="px-3 py-2 font-normal">{tx("moment")}</th>
                <th className="px-3 py-2 font-normal">{tx("type")}</th>
                <th className="px-3 py-2 font-normal">{tx("startingArmies")}</th>
                <th className="px-3 py-2 font-normal">{tx("yourLosses")}</th>
                <th className="px-3 py-2 font-normal">{tx("theirLosses")}</th>
              </tr>
            </thead>
            <tbody>
              {report.fights.map((x) => (
                <tr key={x.from} className="border-t border-border/60">
                  <td className="px-3 py-2 tabular-nums">
                    {clock(x.from)} {pick(lang, "à", "to")} {clock(x.to)}
                  </td>
                  <td className={`px-3 py-2 ${x.kind === "raided" ? "text-danger" : x.kind === "raiding" ? "text-success" : ""}`}>
                    {FIGHT(lang)[x.kind]}
                  </td>
                  <td className="px-3 py-2 tabular-nums">
                    {x.armies.mine} {tx("vs")}{" "}{x.armies.theirs}
                  </td>
                  <td className="px-3 py-2">{losses(x.mine, lang)}</td>
                  <td className="px-3 py-2">{losses(x.theirs, lang)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="text-xs text-muted-foreground">
        {tx("computedFromTheProductionAnd")}</p>
    </div>
  );
}
