import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Aoe4WorldError, getPlayer, getPlayerGames } from "@/lib/aoe4world/client";
import { civLabel, formatTime, modeLabel } from "@/lib/aoe4world/labels";

async function Profile({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();

  let player, games;
  try {
    [player, games] = await Promise.all([getPlayer(id), getPlayerGames(id, 20)]);
  } catch (e) {
    if (e instanceof Aoe4WorldError && e.status === 404) notFound();
    throw e;
  }

  const modes = Object.entries(player.modes)
    .filter(([key, m]) => m.games_count > 0 && m.rating !== undefined && key !== "rm_1v1")
    .sort((a, b) => b[1].games_count - a[1].games_count);

  return (
    <section className="space-y-8">
      <header>
        <h1 className="text-3xl font-bold">{player.name}</h1>
        <p className="text-sm text-zinc-500">
          {player.country?.toUpperCase()} ·{" "}
          <a className="underline" href={player.site_url}>
            voir sur aoe4world
          </a>
        </p>
      </header>

      <div>
        <h2 className="mb-3 text-lg font-semibold">Classements</h2>
        <table className="w-full text-sm">
          <thead className="text-left text-zinc-500">
            <tr>
              <th className="py-1">Mode</th>
              <th>Elo</th>
              <th>Max</th>
              <th>Parties</th>
              <th>Victoires</th>
            </tr>
          </thead>
          <tbody>
            {modes.map(([key, m]) => (
              <tr key={key} className="border-t border-zinc-800">
                <td className="py-1">{modeLabel(key)}</td>
                <td>{m.rating}</td>
                <td>{m.max_rating}</td>
                <td>{m.games_count}</td>
                <td>{m.win_rate?.toFixed(1)} %</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div>
        <h2 className="mb-3 text-lg font-semibold">20 dernières parties</h2>
        <ul className="divide-y divide-zinc-800 text-sm">
          {games.games.map((g) => {
            const me = g.teams.flat().find((t) => t.player.profile_id === id)?.player;
            return (
              <li key={g.game_id} className="flex flex-wrap items-center gap-x-4 py-2">
                <span className={me?.result === "win" ? "text-emerald-400" : "text-rose-400"}>
                  {me?.result === "win" ? "Victoire" : me?.result === "loss" ? "Défaite" : "?"}
                </span>
                <span>{me ? civLabel(me.civilization) : ""}</span>
                <span className="text-zinc-400">
                  {modeLabel(g.kind)} · {g.map} · {formatTime(g.duration)}
                </span>
                <span className="text-zinc-500">{new Date(g.started_at).toLocaleDateString("fr-FR")}</span>
                <Link href={`/aoe4/joueurs/${id}/parties/${g.game_id}`} className="ml-auto text-amber-400 hover:underline">
                  Analyser
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

export default function PlayerPage({ params }: PageProps<"/aoe4/joueurs/[id]">) {
  return (
    <Suspense fallback={<p className="text-zinc-400">Chargement du profil…</p>}>
      <Profile params={params} />
    </Suspense>
  );
}
