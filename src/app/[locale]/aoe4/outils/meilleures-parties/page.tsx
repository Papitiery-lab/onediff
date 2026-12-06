import { Link } from "@/i18n/navigation";
import { Suspense } from "react";
import { civLabel } from "@/games/aoe4/aoe4world/labels";
import { averageRating, bestGames, getTopLadder, topMeta, type TopGame } from "@/games/aoe4/tools/top-games";
import { ResultMark } from "@/components/common/result-mark";
import { Card, CardContent } from "@/components/ui/card";

export const metadata = { title: "Meilleures parties du moment AoE IV" };

const minutes = (s: number) => `${Math.floor(s / 60)} min ${String(Math.round(s % 60)).padStart(2, "0")}`;
const pct = (n: number) => `${n.toFixed(0)} %`;
const day = (iso: string) =>
  new Date(iso).toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "short", timeZone: "Europe/Paris" });

function GameRow({ g, top }: { g: TopGame; top: Set<number> }) {
  const players = g.teams.flat().map((t) => t.player);
  const anchor = players.find((p) => top.has(p.profile_id)) ?? players[0];
  return (
    <li className="space-y-2 py-3">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 text-xs text-muted-foreground">
        <span>
          <span className="score mr-2 text-sm text-foreground">{averageRating(g)}</span>
          {g.map} · {minutes(g.duration)} · {day(g.started_at)}
        </span>
        <span className="flex gap-3">
          <Link href={`/aoe4/joueurs/${anchor.profile_id}/parties/${g.game_id}`} className="text-brand-text hover:underline">
            Analyser
          </Link>
          <a
            href={`https://aoe4world.com/players/${anchor.profile_id}/games/${g.game_id}`}
            target="_blank"
            rel="noreferrer"
            className="hover:text-foreground hover:underline"
          >
            aoe4world
          </a>
        </span>
      </div>
      <div className="grid gap-1 sm:grid-cols-2">
        {players.map((p) => (
          <p key={p.profile_id} className="flex min-w-0 items-center gap-2 text-sm">
            <ResultMark result={p.result} />
            <Link href={`/aoe4/joueurs/${p.profile_id}`} className="truncate font-medium hover:text-brand-text">
              {p.name}
            </Link>
            <span className="shrink-0 text-muted-foreground">
              {civLabel(p.civilization)}
              {p.rating ? ` · ${p.rating}` : ""}
            </span>
          </p>
        ))}
      </div>
    </li>
  );
}

async function Content() {
  const { players, games } = await getTopLadder();
  const top = new Set(players.map((p) => p.profile_id));
  const best = bestGames(games);
  const meta = topMeta(games, top);
  if (!best.length) return <p className="text-muted-foreground">Pas de partie terminée récente chez les meilleurs joueurs.</p>;

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_18rem]">
      <section className="min-w-0 space-y-2">
        <h2 className="text-lg font-semibold">Les parties</h2>
        <p className="text-sm text-muted-foreground">
          Les 20 parties à l&apos;Elo moyen le plus haut parmi les 100 dernières parties classées 1v1 du top 50. Les abandons de moins de 3 minutes sont écartés.
        </p>
        <Card>
          <CardContent>
            <ul className="divide-y divide-border">
              {best.map((g) => (
                <GameRow key={g.game_id} g={g} top={top} />
              ))}
            </ul>
          </CardContent>
        </Card>
      </section>
      <section className="space-y-2">
        <h2 className="text-lg font-semibold">Ce que joue le top 50</h2>
        <p className="text-sm text-muted-foreground">
          Sur leurs {meta.games} dernières parties, soit {meta.picks} choix de civilisation.
        </p>
        <ul className="space-y-1.5">
          {meta.civs.map((c) => (
            <li key={c.civilization} className="text-sm">
              <div className="flex justify-between gap-3">
                <span>{civLabel(c.civilization)}</span>
                <span className="tabular-nums text-muted-foreground">
                  {c.picks} · {pct(c.winRate)} de victoires
                </span>
              </div>
              <span className="mt-1 block h-1.5 bg-muted" aria-hidden>
                <span className="block h-full bg-brand" style={{ width: `${Math.min(100, c.share * 3)}%` }} />
              </span>
            </li>
          ))}
        </ul>
        <p className="text-xs text-muted-foreground">
          Le taux de victoire porte sur peu de parties : il donne une tendance, pas une tier list. Pour les chiffres sur des milliers de
          parties, filtre la{" "}
          <Link href="/aoe4/civilisations?rang=conqueror" className="text-brand-text hover:underline">
            tier list des Conquérants
          </Link>
          .
        </p>
      </section>
    </div>
  );
}

export default function BestGamesPage() {
  return (
    <section className="space-y-5">
      <h1 className="text-4xl font-semibold tracking-tight">Meilleures parties</h1>
      <Suspense fallback={<p className="animate-pulse text-muted-foreground">Chargement des parties…</p>}>
        <Content />
      </Suspense>
    </section>
  );
}
