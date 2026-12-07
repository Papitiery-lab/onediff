import type { EconomyReport } from "@/games/aoe4/analysis/economy";
import { RESOURCES, RESOURCE_LABEL } from "@/games/aoe4/analysis/economy";
import { ArmyChart, type AgeMark } from "./army-chart";
import { ReadingList } from "./matchup-view";
import { useLocale, useTranslations } from "next-intl";
import { pick } from "@/i18n/format";

const nfIn = (lang: string) => new Intl.NumberFormat(lang === "en" ? "en-GB" : "fr-FR");
const clock = (t: number) => `${Math.floor(t / 60)}:${String(Math.round(t % 60)).padStart(2, "0")}`;
const firstAt = (ts: number[], lang: string) => (ts.length ? `${ts.length}, ${pick(lang, "dès", "from")} ${clock(ts[0])}` : pick(lang, "aucune", "none"));

/** Sacred sites and relics per side, with the gold they could bring. */
function HolyTable({ report, solo }: { report: EconomyReport; solo: boolean }) {
  const tx = useTranslations("Aoe4EconomyView");
  const lang = useLocale();
  const nf = nfIn(lang);
  const { mine, theirs } = report.holy;
  if (!mine.sites.length && !mine.relics.length && !theirs.sites.length && !theirs.relics.length) return null;
  const rows = [
    { name: solo ? pick(lang, "Toi", "You") : pick(lang, "Ton équipe", "Your team"), s: mine },
    { name: pick(lang, "En face", "Opponents"), s: theirs },
  ];
  return (
    <div className="overflow-x-auto border border-border bg-card">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-border text-left font-pixel text-[11px] uppercase text-muted-foreground">
            <th className="px-3 py-2 font-normal">{tx("sacredSitesAndRelics")}</th>
            <th className="px-3 py-2 text-right font-normal">{tx("sitesCaptured")}</th>
            <th className="px-3 py-2 text-right font-normal">{tx("relicsDeposited")}</th>
            <th className="px-3 py-2 text-right font-normal">{tx("goldAtMost")}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ name, s }) => (
            <tr key={name} className="border-t border-border/60">
              <td className="px-3 py-2">{name}</td>
              <td className="px-3 py-2 text-right tabular-nums">{firstAt(s.sites, lang)}</td>
              <td className="px-3 py-2 text-right tabular-nums">{firstAt(s.relics, lang)}</td>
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
  const tx = useTranslations("Aoe4EconomyView");
  const lang = useLocale();
  const nf = nfIn(lang);
  const rows = [...report.players].sort((a, b) => Number(b.team === myTeam) - Number(a.team === myTeam));
  return (
    <div className="space-y-5">
      <ReadingList readings={report.readings} />

      <div className="rounded-xl border border-border bg-card p-4">
        <p className="mb-2 text-sm font-medium">{tx("incomePerMinute")}{solo ? "" : pick(lang, " : ce joueur contre la moyenne d’en face", " : this player against the opposing average")}</p>
        <ArmyChart
          points={report.income}
          ages={ages}
          names={{ mine: solo ? pick(lang, "Toi", "You") : pick(lang, "Ce joueur", "This player"), theirs: solo ? pick(lang, "Adversaire", "Opponent") : pick(lang, "Moyenne d’en face", "Opposing average") }}
          label={tx("resourcesGatheredPerMinute")}
          note={pick(lang, "Toutes ressources, échantillonné toutes les 20 s. Traits pointillés : tes passages d'âge.", "All resources, sampled every 20 s. Dashed lines: your age-ups.")}
        />
      </div>

      <HolyTable report={report} solo={solo} />

      <div className="overflow-x-auto border border-border bg-card">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border text-left font-pixel text-[11px] uppercase text-muted-foreground">
              <th className="px-3 py-2 font-normal">{tx("player")}</th>
              {RESOURCES.map((r) => (
                <th key={r} className="px-3 py-2 text-right font-normal">
                  {cap(RESOURCE_LABEL[r])}
                </th>
              ))}
              <th className="px-3 py-2 text-right font-normal">{tx("incomeAt1000")}</th>
              <th className="px-3 py-2 text-right font-normal">{tx("losses")}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((p) => (
              <tr key={p.profileId} className="border-t border-border/60 align-top">
                <td className={`px-3 py-2 ${p.profileId === viewer ? "font-semibold" : ""}`}>
                  {p.name}
                  <span className="block text-xs font-normal text-muted-foreground">{p.team === myTeam ? (solo ? pick(lang, "toi", "you") : pick(lang, "ton équipe", "your team")) : pick(lang, "en face", "opponents")}</span>
                </td>
                {RESOURCES.map((r) => (
                  <td key={r} className="px-3 py-2 text-right tabular-nums">
                    {nf.format(p.gathered[r])}
                    <span className={`block text-xs ${p.bankWeighted[r] >= 500 ? "text-danger" : "text-muted-foreground"}`}>
                      {tx("bank")}{" "}{nf.format(p.bank[r])}
                    </span>
                  </td>
                ))}
                <td className="px-3 py-2 text-right tabular-nums">{nf.format(p.income10)}{tx("min")}</td>
                <td className="px-3 py-2 text-right tabular-nums">{p.lostValue ? nf.format(p.lostValue) : "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-muted-foreground">
        {tx("gatheredOverTheGameWith")}</p>
    </div>
  );
}
