import { Link } from "@/i18n/navigation";
import { useLocale } from "next-intl";
import type { PlayerSplit } from "@/games/aoe4/analysis/player-split";
import { CivSlugFlag } from "@/games/aoe4/components/civ-flag";
import { cn } from "@/lib/utils";

const nfIn = (lang: string) => new Intl.NumberFormat(lang === "en" ? "en-GB" : "fr-FR");
const PARTS = [
  { key: "army", color: "#e5392f" },
  { key: "eco", color: "#3fc24a" },
  { key: "other", color: "#2f7bff" },
  { key: "unspent", color: "#8a8a8a" },
] as const;

export type PlayerSplitLabels = {
  army: string;
  eco: string;
  other: string;
  unspent: string;
  kills: string;
  deaths: string;
  killed: string;
  lost: string;
  efficiency: string;
  note: string;
  you: string;
};

/**
 * One card per player: where the resources went (army, economy, buildings and techs, never spent),
 * then the fights taken alone (units killed and lost, value killed against value lost).
 */
export function PlayerSplitView({ rows, viewer, labels }: { rows: PlayerSplit[]; viewer: number; labels: PlayerSplitLabels }) {
  const locale = useLocale();
  const nf = nfIn(locale);
  const myTeam = rows.find((r) => r.profileId === viewer)?.team;
  // The player being read first, then their team, then the other side (UI/UX review, 13/12).
  const sorted = [...rows].sort((a, b) => Number(b.profileId === viewer) - Number(a.profileId === viewer) || Number(b.team === myTeam) - Number(a.team === myTeam) || a.team - b.team);
  return (
    <div className="space-y-3">
      <div className="grid gap-3 md:grid-cols-2">
        {sorted.map((r) => (
          <article key={r.profileId} className={cn("space-y-3 rounded-xl border bg-card p-4", r.profileId === viewer ? "border-brand ring-1 ring-brand/40" : "border-border")}>
            <h3 className="flex flex-wrap items-center gap-x-2 text-sm font-semibold">
              {r.civ && <CivSlugFlag civ={r.civ} lang={locale === "en" ? "en" : "fr"} />}
              <Link href={`/aoe4/joueurs/${r.profileId}`} className="hover:text-brand-text hover:underline">{r.name}</Link>
              {r.profileId === viewer && <span className="text-xs font-normal text-primary">{labels.you}</span>}
            </h3>
            <div className="flex h-3 overflow-hidden rounded-full bg-muted" role="img" aria-label={PARTS.map((p) => `${labels[p.key]} ${share(r[p.key], r.total)} %`).join(", ")}>
              {PARTS.map((p) => (
                <span key={p.key} style={{ width: `${(r[p.key] / (r.total || 1)) * 100}%`, background: p.color }} />
              ))}
            </div>
            <ul className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
              {PARTS.map((p) => (
                <li key={p.key} className="flex items-center gap-2">
                  <span className="size-2.5 shrink-0 rounded-full" style={{ background: p.color }} />
                  <span className="text-muted-foreground">{labels[p.key]}</span>
                  <span className="ml-auto whitespace-nowrap tabular-nums">{share(r[p.key], r.total)} %</span>
                </li>
              ))}
            </ul>
            <dl className="grid grid-cols-2 gap-x-4 gap-y-1 border-t border-border/60 pt-3 text-sm">
              <Stat label={labels.kills} value={nf.format(r.kills)} />
              <Stat label={labels.deaths} value={nf.format(r.deaths)} />
              <Stat label={labels.killed} value={nf.format(r.killedValue)} />
              <Stat label={labels.lost} value={nf.format(r.lostValue)} />
              <Stat label={labels.efficiency} value={r.efficiency === null ? "–" : `×${r.efficiency.toFixed(2)}`} strong />
            </dl>
          </article>
        ))}
      </div>
      <p className="text-xs text-muted-foreground">{labels.note}</p>
    </div>
  );
}

const share = (n: number, total: number) => (total > 0 ? Math.round((n / total) * 100) : 0);

function Stat({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <>
      <dt className="text-muted-foreground">{label}</dt>
      <dd className={cn("text-right tabular-nums", strong && "font-semibold")}>{value}</dd>
    </>
  );
}
