import type { EconomyReport } from "@/games/aoe4/analysis/economy";
import { RESOURCES, RESOURCE_LABEL } from "@/games/aoe4/analysis/economy";
import { ArmyChart, type AgeMark } from "./army-chart";
import { ReadingList } from "./matchup-view";

const nf = new Intl.NumberFormat("fr-FR");
const clock = (t: number) => `${Math.floor(t / 60)}:${String(Math.round(t % 60)).padStart(2, "0")}`;
const firstAt = (ts: number[]) => (ts.length ? `${ts.length}, dès ${clock(ts[0])}` : "aucune");

/** Sacred sites and relics per side, with the gold they could bring. */
function HolyTable({ report, solo }: { report: EconomyReport; solo: boolean }) {
  const { mine, theirs } = report.holy;
  if (!mine.sites.length && !mine.relics.length && !theirs.sites.length && !theirs.relics.length) return null;
  const rows = [
    { name: solo ? "Toi" : "Ton équipe", s: mine },
    { name: "En face", s: theirs },
  ];
  return (
    <div className="overflow-x-auto border border-border bg-card">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-border text-left font-pixel text-[11px] uppercase text-muted-foreground">
            <th className="px-3 py-2 font-normal">Lieux sacrés et reliques</th>
            <th className="px-3 py-2 text-right font-normal">Prises de lieux</th>
            <th className="px-3 py-2 text-right font-normal">Reliques déposées</th>
            <th className="px-3 py-2 text-right font-normal">Or, au plus</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ name, s }) => (
            <tr key={name} className="border-t border-border/60">
              <td className="px-3 py-2">{name}</td>
              <td className="px-3 py-2 text-right tabular-nums">{firstAt(s.sites)}</td>
              <td className="px-3 py-2 text-right tabular-nums">{firstAt(s.relics)}</td>
              <td className="px-3 py-2 text-right tabular-nums">{s.gold ? nf.format(s.gold) : "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Resources one by one: readings, income over time, and a table per player. */
export function EconomyView({ report, viewer, myTeam, ages, solo }: { report: EconomyReport; viewer: number; myTeam: number; ages: AgeMark[]; solo: boolean }) {
  const rows = [...report.players].sort((a, b) => Number(b.team === myTeam) - Number(a.team === myTeam));
  return (
    <div className="space-y-5">
      <ReadingList readings={report.readings} />

      <div className="rounded-xl border border-border bg-card p-4">
        <p className="mb-2 text-sm font-medium">Revenu par minute{solo ? "" : " : ce joueur contre la moyenne d’en face"}</p>
        <ArmyChart
          points={report.income}
          ages={ages}
          names={{ mine: solo ? "Toi" : "Ce joueur", theirs: solo ? "Adversaire" : "Moyenne d’en face" }}
          label="Ressources récoltées par minute"
          note="Toutes ressources, échantillonné toutes les 20 s. Traits pointillés : tes passages d'âge."
        />
      </div>

      <HolyTable report={report} solo={solo} />

      <div className="overflow-x-auto border border-border bg-card">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border text-left font-pixel text-[11px] uppercase text-muted-foreground">
              <th className="px-3 py-2 font-normal">Joueur</th>
              {RESOURCES.map((r) => (
                <th key={r} className="px-3 py-2 text-right font-normal">
                  {cap(RESOURCE_LABEL[r])}
                </th>
              ))}
              <th className="px-3 py-2 text-right font-normal">Revenu à 10:00</th>
              <th className="px-3 py-2 text-right font-normal">Pertes</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((p) => (
              <tr key={p.profileId} className="border-t border-border/60 align-top">
                <td className={`px-3 py-2 ${p.profileId === viewer ? "font-semibold" : ""}`}>
                  {p.name}
                  <span className="block text-xs font-normal text-muted-foreground">{p.team === myTeam ? (solo ? "toi" : "ton équipe") : "en face"}</span>
                </td>
                {RESOURCES.map((r) => (
                  <td key={r} className="px-3 py-2 text-right tabular-nums">
                    {nf.format(p.gathered[r])}
                    <span className={`block text-xs ${p.bankWeighted[r] >= 500 ? "text-danger" : "text-muted-foreground"}`}>
                      réserve {nf.format(p.bank[r])}
                    </span>
                  </td>
                ))}
                <td className="px-3 py-2 text-right tabular-nums">{nf.format(p.income10)}/min</td>
                <td className="px-3 py-2 text-right tabular-nums">{p.lostValue ? nf.format(p.lostValue) : "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-muted-foreground">
        Récolté sur la partie, avec la réserve moyenne après 5:00 (en rouge quand elle pèse trop : une réserve compte pleinement avant le Château, un peu moins au Château, très peu en Impérial ou à la population maximale). Pertes : ressources perdues en
        unités et villageois, d&apos;après les coûts de data.aoe4world.
      </p>
    </div>
  );
}
