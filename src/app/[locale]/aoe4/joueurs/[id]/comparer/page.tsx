import { Link } from "@/i18n/navigation";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ResultMark } from "@/components/common/result-mark";
import { mergeGames, parseProfileIds, totalsByMode } from "@/games/aoe4/aoe4world/accounts";
import { Aoe4WorldError, getPlayer, getPlayerGames, searchPlayers } from "@/games/aoe4/aoe4world/client";
import { civLabel, formatTime, modeLabel } from "@/games/aoe4/aoe4world/labels";
import { civTally, frequentTeammates, headToHead, mapTally } from "@/games/aoe4/aoe4world/player-stats";
import { rankLevelLabel } from "@/games/aoe4/aoe4world/stats";
import type { Game, ModeStats, Player } from "@/games/aoe4/aoe4world/types";
import { PlayerTabs } from "@/games/aoe4/components/player-tabs";
import { RankBadge } from "@/games/aoe4/components/rank-badge";
import { StatBlock, WinRow } from "@/games/aoe4/components/stat-blocks";

type Search = { b?: string };

const LADDERS = [
  { key: "rm_solo", label: "Classé solo" },
  { key: "rm_team", label: "Classé équipe" },
] as const;

/** Second player from ?b=: an id, an aoe4world link, or a name (first search result). */
async function resolve(input: string | undefined): Promise<number | null> {
  const text = input?.trim();
  if (!text) return null;
  const [id] = parseProfileIds(text, 1);
  if (id && /^\s*(https?:\/\/\S*players\/)?\d+/.test(text)) return id;
  const found = await searchPlayers(text).catch(() => ({ players: [] }));
  return found.players[0]?.profile_id ?? null;
}

async function recentGames(id: number): Promise<Game[]> {
  return (await getPlayerGames(id, { limit: 50 }).catch(() => ({ games: [] }))).games;
}

function Ladder({ m }: { m?: ModeStats }) {
  const ranked = !!m?.rank_level && m.rank_level !== "unranked" && m.games_count > 0;
  return (
    <div className="flex items-center gap-3">
      <RankBadge level={ranked ? m!.rank_level : "unranked"} size={40} label={false} />
      <div>
        <p className="font-pixel text-sm uppercase">{ranked ? rankLevelLabel(m!.rank_level) : "Non classé"}</p>
        <p className="text-xs text-muted-foreground tabular-nums">
          {ranked ? `${m!.rating} points · ` : ""}
          {m?.games_count ?? 0} parties{m?.win_rate !== undefined ? ` · ${Math.round(m.win_rate)} %` : ""}
        </p>
      </div>
    </div>
  );
}

function Side({ p, games }: { p: Player; games: Game[] }) {
  const mine = mergeGames([{ account: p.profile_id, games }]);
  const civs = civTally(mine).slice(0, 4);
  const maps = mapTally(mine).slice(0, 4);
  const modes = totalsByMode([p]).slice(0, 6);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <h2 className="no-pixel truncate text-2xl font-semibold">
        <Link className="hover:underline" href={`/aoe4/joueurs/${p.profile_id}`}>
          {p.name}
        </Link>
      </h2>
      <StatBlock title="Saison en cours">
        {LADDERS.map((l) => (
          <div key={l.key} className="flex items-center justify-between gap-3">
            <span className="text-xs text-muted-foreground">{l.label}</span>
            <Ladder m={p.modes[l.key]} />
          </div>
        ))}
      </StatBlock>
      <StatBlock title="Modes">
        <table className="w-full text-sm">
          <tbody>
            {modes.map((m) => (
              <tr key={m.mode} className="border-t border-border first:border-0">
                <td className="py-1.5">{modeLabel(m.mode)}</td>
                <td className="py-1.5 text-right tabular-nums text-muted-foreground">{m.games}</td>
                <td className="score py-1.5 text-right tabular-nums">{Math.round(m.winRate)} %</td>
              </tr>
            ))}
          </tbody>
        </table>
      </StatBlock>
      <StatBlock title="Civilisations" hint={`Sur les ${mine.length} dernières parties`}>
        {civs.map((c) => (
          <WinRow key={c.key} name={civLabel(c.key)} rate={c.winRate} games={c.games} wins={c.wins} />
        ))}
      </StatBlock>
      <StatBlock title="Cartes">
        {maps.map((m) => (
          <WinRow key={m.key} name={m.key} rate={m.winRate} games={m.games} wins={m.wins} />
        ))}
      </StatBlock>
    </div>
  );
}

async function Compare({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Search> }) {
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const sp = await searchParams;

  let a: Player;
  try {
    a = await getPlayer(id);
  } catch (e) {
    if (e instanceof Aoe4WorldError && e.status === 404) notFound();
    throw e;
  }
  const gamesA = await recentGames(id);
  const suggestions = frequentTeammates(mergeGames([{ account: id, games: gamesA }]), [id], 2, 4);
  const bId = await resolve(sp.b);
  const b = bId && bId !== id ? await getPlayer(bId).catch(() => null) : null;
  const path = `/aoe4/joueurs/${id}/comparer`;

  const form = (
    <form action={path} className="flex max-w-xl gap-2">
      <Input name="b" defaultValue={sp.b} placeholder="Pseudo, identifiant ou lien aoe4world" aria-label="Joueur à comparer" className="h-10" required />
      <Button type="submit" size="lg" className="h-10 bg-brand text-on-brand btn-press">
        Comparer
      </Button>
    </form>
  );

  const header = (
    <>
      <header className="space-y-1">
        <h1 className="text-4xl font-semibold tracking-tight">{a.name}</h1>
        <p className="text-sm text-muted-foreground">Face à face avec un autre joueur : ensemble, l’un contre l’autre, et côte à côte.</p>
      </header>
      <PlayerTabs id={id} current="comparer" />
      {form}
      {suggestions.length > 0 && (
        <p className="flex flex-wrap items-center gap-2 text-sm">
          <span className="text-muted-foreground">Coéquipiers fréquents :</span>
          {suggestions.map((s) => (
            <Link key={s.profileId} href={`${path}?b=${s.profileId}`} className="border border-border px-2.5 py-1 hover:border-brand">
              {s.name}
            </Link>
          ))}
        </p>
      )}
    </>
  );

  if (!b) {
    return (
      <div className="space-y-6">
        {header}
        {sp.b && <p className="text-muted-foreground">Aucun joueur trouvé pour « {sp.b} ».</p>}
      </div>
    );
  }

  const [shared, gamesB] = await Promise.all([
    getPlayerGames(id, { limit: 50, withPlayer: b.profile_id }).catch(() => ({ games: [] as Game[], total_count: 0 })),
    recentGames(b.profile_id),
  ]);
  const h = headToHead(shared.games, id, b.profile_id);

  return (
    <div className="space-y-6">
      {header}

      <section aria-labelledby="ensemble" className="space-y-3">
        <h2 id="ensemble" className="text-xl font-semibold">
          {a.name} et {b.name}
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {[
            { label: "Ensemble", x: h.together, hint: "Même équipe" },
            { label: `${a.name} contre ${b.name}`, x: h.against, hint: `Victoires de ${a.name}` },
          ].map(({ label, x, hint }) => (
            <StatBlock key={label} title={label} hint={hint}>
              <p className="tabular-nums">
                <span className="score text-3xl">{x.games ? `${x.winRate} %` : "—"}</span>
                <span className="text-sm text-muted-foreground">
                  {" "}
                  · {x.games} partie{x.games > 1 ? "s" : ""} · {x.wins} victoire{x.wins > 1 ? "s" : ""}
                </span>
              </p>
            </StatBlock>
          ))}
        </div>
        {h.latest.length > 0 && (
          <div className="divide-y divide-border rounded-xl border border-border bg-card px-4">
            {h.latest.map(({ game, together, result }) => (
              <Link
                key={game.game_id}
                href={`/aoe4/joueurs/${id}/parties/${game.game_id}`}
                className="flex flex-wrap items-center gap-x-4 gap-y-1 py-2.5 text-sm hover:text-brand-text"
              >
                <ResultMark result={result} />
                <span className="font-medium">{together ? "Ensemble" : "Face à face"}</span>
                <span className="text-muted-foreground">
                  {modeLabel(game.kind)} · {game.map} · {formatTime(game.duration)}
                </span>
                <span className="ml-auto text-muted-foreground">{new Date(game.started_at).toLocaleDateString("fr-FR")}</span>
              </Link>
            ))}
          </div>
        )}
        <p className="text-xs text-muted-foreground">
          Sur les {shared.games.length} dernières parties communes
          {shared.total_count && shared.total_count > shared.games.length ? `, sur ${shared.total_count} au total` : ""}.
        </p>
      </section>

      <section aria-label="Côte à côte" className="grid gap-6 md:grid-cols-2">
        <Side p={a} games={gamesA} />
        <Side p={b} games={gamesB} />
      </section>
    </div>
  );
}

export default function ComparePage({ params, searchParams }: PageProps<"/[locale]/aoe4/joueurs/[id]/comparer">) {
  return (
    <Suspense fallback={<p className="text-muted-foreground">Chargement de la comparaison…</p>}>
      <Compare params={params} searchParams={searchParams as Promise<Search>} />
    </Suspense>
  );
}
