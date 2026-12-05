import { Link } from "@/i18n/navigation";
import { Suspense } from "react";
import { getMapCivStats, getMapStats } from "@/games/aoe4/aoe4world/client";
import { civLabel } from "@/games/aoe4/aoe4world/labels";
import type { CivStat } from "@/games/aoe4/aoe4world/types";
import { MIN_GAMES, STATS_MODES } from "@/games/aoe4/aoe4world/stats";
import { FilterLinks, withParams } from "@/components/common/filter-links";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export const metadata = { title: "Cartes AoE IV" };

type Search = { mode?: string; carte?: string };
const PATH = "/aoe4/outils/cartes";
const minutes = (s?: number) => (s ? `${Math.floor(s / 60)} min ${String(Math.round(s % 60)).padStart(2, "0")}` : "–");
const pct = (n: number) => `${n.toFixed(1).replace(".", ",")} %`;

function Col({ title, rows }: { title: string; rows: CivStat[] }) {
  return (
    <div className="space-y-1">
      <p className="text-sm font-medium">{title}</p>
      {rows.map((c) => (
        <p key={c.civilization} className="flex justify-between gap-3 text-sm">
          <span>{civLabel(c.civilization)}</span>
          <span className={cn("tabular-nums", c.win_rate >= 50 ? "text-success" : "text-danger")}>{pct(c.win_rate)}</span>
        </p>
      ))}
    </div>
  );
}

async function MapDetail({ mode, mapId }: { mode: string; mapId: number }) {
  const stats = await getMapCivStats(mode, mapId);
  const ranked = stats.data.filter((c) => c.games_count >= MIN_GAMES).sort((a, b) => b.win_rate - a.win_rate);
  if (!ranked.length) return <p className="text-sm text-muted-foreground">Pas assez de parties sur cette carte.</p>;
  return (
    <div className="grid gap-6 sm:grid-cols-2">
      <Col title="Les civilisations qui y gagnent le plus" rows={ranked.slice(0, 5)} />
      <Col title="Celles qui y souffrent le plus" rows={ranked.slice(-5).reverse()} />
    </div>
  );
}

async function Maps({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const mode = STATS_MODES.some((m) => m.id === sp.mode) ? sp.mode! : "rm_solo";
  const data = await getMapStats(mode);
  const total = data.data.reduce((s, m) => s + m.games_count, 0);
  // Event and custom maps with a handful of games are left out.
  const maps = data.data.filter((m) => m.games_count >= MIN_GAMES).sort((a, b) => b.games_count - a.games_count);
  const open = maps.find((m) => String(m.map_id) === sp.carte);
  const base = { mode: mode === "rm_solo" ? undefined : mode };

  return (
    <>
      <FilterLinks
        label="Mode"
        current={mode}
        items={STATS_MODES.map((m) => ({ value: m.id, label: m.label, href: withParams(PATH, {}, { mode: m.id === "rm_solo" ? undefined : m.id }) }))}
      />
      <p className="text-sm text-muted-foreground">
        {total.toLocaleString("fr-FR")} parties analysées par aoe4world, patch {data.patch.split(",").pop()}. Clique sur une carte pour
        voir ses civilisations.
      </p>
      <ul className="space-y-2">
        {maps.map((m) => {
          const isOpen = open?.map_id === m.map_id;
          return (
            <li key={m.map_id}>
              <Card size="sm" className={cn(isOpen && "border-brand")}>
                <CardContent className="space-y-3">
                  <Link
                    href={withParams(PATH, base, { carte: isOpen ? undefined : String(m.map_id) })}
                    aria-expanded={isOpen}
                    className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 hover:text-brand-text"
                  >
                    <span className="font-medium">{m.map}</span>
                    <span className="flex flex-wrap gap-x-4 text-xs text-muted-foreground tabular-nums">
                      <span>{((m.games_count / total) * 100).toFixed(1).replace(".", ",")} % des parties</span>
                      <span>durée médiane {minutes(m.duration_median)}</span>
                      {m.highest_win_rate_civilization && <span>meilleure civ : {civLabel(m.highest_win_rate_civilization)}</span>}
                    </span>
                  </Link>
                  {isOpen && (
                    <>
                      <Suspense fallback={<p className="text-sm text-muted-foreground">Chargement…</p>}>
                        <MapDetail mode={mode} mapId={m.map_id} />
                      </Suspense>
                      <Link
                        href={withParams("/aoe4/civilisations", {}, { mode: base.mode, carte: String(m.map_id) })}
                        className="inline-block text-sm text-brand-text hover:underline"
                      >
                        Tier list complète sur {m.map}
                      </Link>
                    </>
                  )}
                </CardContent>
              </Card>
            </li>
          );
        })}
      </ul>
    </>
  );
}

export default function MapsPage({ searchParams }: PageProps<"/[locale]/aoe4/outils/cartes">) {
  return (
    <section className="space-y-5">
      <h1 className="text-4xl font-semibold tracking-tight">Cartes</h1>
      <Suspense fallback={<p className="animate-pulse text-muted-foreground">Chargement des cartes…</p>}>
        <Maps searchParams={searchParams as Promise<Search>} />
      </Suspense>
    </section>
  );
}
