import { getLocale, getTranslations } from "next-intl/server";
import { ResultMark } from "@/components/common/result-mark";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Link } from "@/i18n/navigation";
import { intlLocale, type Lang } from "@/i18n/format";
import { civLabel, formatTime } from "@/games/aoe4/aoe4world/labels";
import { gameMap } from "@/games/aoe4/maps/all-maps";
import { getCustomGames } from "@/games/aoe4/relic/client";
import type { CustomGame, CustomPlayer } from "@/games/aoe4/relic/custom-games";

const mapLabel = (g: CustomGame, lang: Lang) => {
  const m = gameMap(g.map);
  return m ? (lang === "en" ? m.en : m.fr) : g.mapName;
};

function Side({ players, lang }: { players: CustomPlayer[]; lang: Lang }) {
  return (
    <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
      {players.map((p) => (
        <span key={p.profileId} className="flex min-w-0 items-center gap-1.5">
          {p.civ && <img src={`/aoe4/flags/${p.civ}.png`} alt={civLabel(p.civ, lang)} title={civLabel(p.civ, lang)} width={36} height={20} className="h-4 w-auto shrink-0" />}
          <Link href={`/aoe4/joueurs/${p.profileId}`} className="truncate hover:text-brand-text hover:underline">
            {p.name}
          </Link>
        </span>
      ))}
    </span>
  );
}

/** One custom game seen from `id`: result, own side, the other side, map, length and date. No link: no analysis exists for these. */
export function CustomGameRow({ game, id, lang, vs }: { game: CustomGame; id: number; lang: Lang; vs: string }) {
  const me = game.players.find((p) => p.profileId === id);
  const mine = game.players.filter((p) => p.team === me?.team);
  const others = game.players.filter((p) => p.team !== me?.team);
  return (
    <li data-motion="1" className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2.5 text-sm">
      <ResultMark result={me ? (me.won ? "win" : "loss") : null} />
      <Side players={mine} lang={lang} />
      <span className="text-xs text-muted-foreground">{vs}</span>
      <Side players={others} lang={lang} />
      <span className="ml-auto text-xs text-muted-foreground tabular-nums">
        {mapLabel(game, lang)} · {formatTime(game.duration, lang)} ·{" "}
        {new Date(game.startedAt * 1000).toLocaleDateString(intlLocale(lang), { day: "2-digit", month: "2-digit", timeZone: "Europe/Paris" })}
      </span>
    </li>
  );
}

/**
 * The player's custom games, under the history. They stay apart: nothing here feeds ranked figures, tiers or progress.
 * Renders nothing when there is none or when the game's service does not answer.
 */
export async function CustomGamesCard({ id }: { id: number | number[] }) {
  // "My games" covers every account of the player: one list, a game two of them played counted once.
  const ids = Array.isArray(id) ? id : [id];
  const [lists, lang, t] = await Promise.all([Promise.all(ids.map((x) => getCustomGames(x))), getLocale() as Promise<Lang>, getTranslations("Aoe4Player")]);
  const seen = new Set<number>();
  const games = lists
    .flatMap((list, i) => list.map((game) => ({ game, account: ids[i] })))
    .filter((x) => !seen.has(x.game.id) && seen.add(x.game.id))
    .sort((a, b) => b.game.startedAt - a.game.startedAt);
  if (games.length === 0) return null;
  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("customTitle")}</CardTitle>
        <p className="text-sm text-muted-foreground">{t("customHint")}</p>
      </CardHeader>
      <CardContent>
        <ul className="divide-y divide-border">
          {games.slice(0, 20).map(({ game, account }) => (
            <CustomGameRow key={game.id} game={game} id={account} lang={lang} vs={t("customVs")} />
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
