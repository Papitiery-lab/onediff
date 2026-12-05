import { Link } from "@/i18n/navigation";
import { Suspense } from "react";
import { getCivStats, getMapCivStats, getMapStats } from "@/games/aoe4/aoe4world/client";
import { civLabel } from "@/games/aoe4/aoe4world/labels";
import { bracketLabel, bracketsFor, MIN_GAMES, STATS_MODES, tierList, type Tier } from "@/games/aoe4/aoe4world/stats";
import { civCodeFromSlug } from "@/games/aoe4/aoe4guides/civs";
import { FilterLinks, withParams } from "@/components/common/filter-links";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export const metadata = { title: "Tier list des civilisations AoE IV" };

type Search = { mode?: string; elo?: string; carte?: string };
const PATH = "/aoe4/civilisations";

const TIER_STYLE: Record<Tier, string> = {
  S: "bg-brand text-on-brand",
  A: "bg-mustard text-on-brand",
  B: "bg-teal text-on-brand",
  C: "bg-secondary text-foreground",
  D: "bg-muted text-muted-foreground",
};
const TIER_TEXT: Record<Tier, string> = {
  S: "53 % de victoires ou plus",
  A: "de 51 à 53 %",
  B: "de 49 à 51 %",
  C: "de 47 à 49 %",
  D: "moins de 47 %",
};

async function Stats({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const mode = STATS_MODES.some((m) => m.id === sp.mode) ? sp.mode! : "rm_solo";
  const brackets = bracketsFor(mode);
  const elo = sp.elo && brackets.includes(sp.elo) ? sp.elo : undefined;
  const mapsData = await getMapStats(mode, { rating: elo });
  const maps = [...mapsData.data].sort((a, b) => b.games_count - a.games_count);
  const mapId = maps.find((m) => String(m.map_id) === sp.carte)?.map_id;
  const stats = mapId ? await getMapCivStats(mode, mapId, { rating: elo }) : await getCivStats(mode, { rating: elo });
  const { tiers, tooFew } = tierList(stats.data);
  const total = stats.data.reduce((s, c) => s + c.games_count, 0);
  const base = { mode: mode === "rm_solo" ? undefined : mode, elo, carte: mapId ? String(mapId) : undefined };

  return (
    <>
      <div className="space-y-2">
        <FilterLinks
          label="Mode"
          current={mode}
          items={STATS_MODES.map((m) => ({
            value: m.id,
            label: m.label,
            // Elo brackets differ between ranked and quick match: reset it when switching.
            href: withParams(PATH, {}, { mode: m.id === "rm_solo" ? undefined : m.id, carte: base.carte }),
          }))}
        />
        <FilterLinks
          label="Elo"
          current={elo ?? "all"}
          items={[
            { value: "all", label: "Tous les Elo", href: withParams(PATH, base, { elo: undefined }) },
            ...brackets.map((b) => ({ value: b, label: bracketLabel(b), href: withParams(PATH, base, { elo: b }) })),
          ]}
        />
        <form action={PATH} className="flex flex-wrap items-center gap-2">
          {base.mode && <input type="hidden" name="mode" value={base.mode} />}
          {elo && <input type="hidden" name="elo" value={elo} />}
          <label htmlFor="carte" className="text-sm text-muted-foreground">
            Carte
          </label>
          <select
            id="carte"
            name="carte"
            defaultValue={mapId ? String(mapId) : ""}
            className="h-10 rounded-md border border-border bg-card px-3 text-base sm:text-sm"
          >
            <option value="">Toutes les cartes</option>
            {maps.map((m) => (
              <option key={m.map_id} value={m.map_id}>
                {m.map} ({m.games_count.toLocaleString("fr-FR")} parties)
              </option>
            ))}
          </select>
          <button className="h-10 rounded-md border border-border px-4 text-sm hover:bg-muted">Afficher</button>
        </form>
      </div>

      <p className="text-sm text-muted-foreground">
        {total.toLocaleString("fr-FR")} parties analysées par aoe4world, patch {stats.patch.split(",").pop()}. Une civilisation
        est classée selon son taux de victoire ; sous {MIN_GAMES} parties, elle n&apos;est pas classée.
      </p>

      <div className="space-y-3">
        {tiers.map(({ tier, civs }) => (
          <Card key={tier} size="sm">
            <CardContent className="flex gap-4">
              <div className="flex w-14 shrink-0 flex-col items-center gap-1">
                <span className={cn("flex size-10 items-center justify-center rounded-md text-lg font-bold", TIER_STYLE[tier])}>
                  {tier}
                </span>
                <span className="text-center text-[10px] leading-tight text-muted-foreground">{TIER_TEXT[tier]}</span>
              </div>
              {civs.length === 0 ? (
                <p className="self-center text-sm text-muted-foreground">Aucune civilisation.</p>
              ) : (
                <ul className="grid flex-1 gap-x-6 gap-y-1 sm:grid-cols-2">
                  {civs.map((c) => {
                    const code = civCodeFromSlug(c.civilization);
                    return (
                      <li key={c.civilization} className="flex items-baseline justify-between gap-3 py-1 text-sm">
                        {code ? (
                          <Link href={`/aoe4/builds?civ=${code}`} className="font-medium hover:text-brand-text" title="Voir les builds">
                            {civLabel(c.civilization)}
                          </Link>
                        ) : (
                          <span className="font-medium">{civLabel(c.civilization)}</span>
                        )}
                        <span className="flex gap-3 text-xs text-muted-foreground tabular-nums">
                          <span className="font-medium text-foreground">{c.win_rate.toFixed(1).replace(".", ",")} %</span>
                          {c.pick_rate !== undefined && <span>jouée {c.pick_rate.toFixed(1).replace(".", ",")} %</span>}
                          <span className="hidden sm:inline">{c.games_count.toLocaleString("fr-FR")} parties</span>
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      {tooFew.length > 0 && (
        <p className="text-sm text-muted-foreground">
          Pas assez de parties pour classer : {tooFew.map((c) => civLabel(c.civilization)).join(", ")}.
        </p>
      )}
    </>
  );
}

export default function CivsPage({ searchParams }: PageProps<"/[locale]/aoe4/civilisations">) {
  return (
    <section className="space-y-5">
      <h1 className="text-4xl font-semibold tracking-tight">Civilisations</h1>
      <Suspense fallback={<p className="text-muted-foreground">Chargement des statistiques…</p>}>
        <Stats searchParams={searchParams as Promise<Search>} />
      </Suspense>
    </section>
  );
}
