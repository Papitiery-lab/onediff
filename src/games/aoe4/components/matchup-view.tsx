import { CircleAlert, CircleCheck, Info, TriangleAlert } from "lucide-react";
import type { Fight, MatchupReport, Reading } from "@/games/aoe4/analysis/matchup";
import { ArmyChart } from "./army-chart";

const clock = (t: number) => `${Math.floor(t / 60)}:${String(Math.round(t % 60)).padStart(2, "0")}`;

const TONE: Record<Reading["tone"], { icon: typeof Info; color: string; ring: string }> = {
  good: { icon: CircleCheck, color: "text-success", ring: "border-success/60" },
  risky: { icon: TriangleAlert, color: "text-mustard", ring: "border-mustard/70" },
  bad: { icon: CircleAlert, color: "text-danger", ring: "border-danger/60" },
  info: { icon: Info, color: "text-muted-foreground", ring: "border-border" },
};

const FIGHT: Record<Fight["kind"], string> = { raided: "Raid subi", raiding: "Raid mené", battle: "Combat" };
const losses = (x: Fight["mine"]) =>
  [x.villagers && `${x.villagers} vill.`, x.units && `${x.units} unités`, x.buildings && `${x.buildings} bât.`].filter(Boolean).join(", ") || "rien";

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
  const f = report.me.facts;
  const ages = [
    f.feudalAt !== null && { at: f.feudalAt, label: "Féodal" },
    f.castleAt !== null && { at: f.castleAt, label: "Château" },
    f.imperialAt !== null && { at: f.imperialAt, label: "Impérial" },
  ].filter((a): a is { at: number; label: string } => Boolean(a));

  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="font-pixel text-[11px] uppercase text-muted-foreground">Toi</p>
          <p className="mt-1 font-medium">
            {report.me.opening.label} <span className="tabular-nums text-muted-foreground">{report.me.opening.confidence} %</span>
          </p>
          <p className="text-xs text-muted-foreground">{report.me.opening.reason}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="font-pixel text-[11px] uppercase text-muted-foreground">En face</p>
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
        <p className="mb-2 text-sm font-medium">Unités militaires en vie</p>
        <ArmyChart
          points={report.armies}
          ages={ages}
          villagerDeaths={report.villagerDeaths}
          names={{ mine: solo ? "Toi" : "Ton équipe", theirs: "En face" }}
        />
      </div>

      {report.fights.length > 0 && (
        <div className="overflow-x-auto rounded-xl border border-border bg-card">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left font-pixel text-[11px] uppercase text-muted-foreground">
                <th className="px-3 py-2 font-normal">Moment</th>
                <th className="px-3 py-2 font-normal">Type</th>
                <th className="px-3 py-2 font-normal">Armées au départ</th>
                <th className="px-3 py-2 font-normal">Tes pertes</th>
                <th className="px-3 py-2 font-normal">Ses pertes</th>
              </tr>
            </thead>
            <tbody>
              {report.fights.map((x) => (
                <tr key={x.from} className="border-t border-border/60">
                  <td className="px-3 py-2 tabular-nums">
                    {clock(x.from)} à {clock(x.to)}
                  </td>
                  <td className={`px-3 py-2 ${x.kind === "raided" ? "text-danger" : x.kind === "raiding" ? "text-success" : ""}`}>
                    {FIGHT[x.kind]}
                  </td>
                  <td className="px-3 py-2 tabular-nums">
                    {x.armies.mine} contre {x.armies.theirs}
                  </td>
                  <td className="px-3 py-2">{losses(x.mine)}</td>
                  <td className="px-3 py-2">{losses(x.theirs)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="text-xs text-muted-foreground">
        Calculé avec les heures de production et de mort de chaque unité du résumé aoe4world. Le résumé ne dit pas où ni
        par qui une unité a été tuée : un raid, c&apos;est un moment où un camp perd des villageois ou des bâtiments
        nettement plus que l&apos;autre.
      </p>
    </div>
  );
}
