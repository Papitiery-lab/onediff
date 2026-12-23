import { getLocale, getTranslations } from "next-intl/server";
import { FilterLinks, withParams } from "@/components/common/filter-links";
import { ShowMore } from "@/components/common/show-more";
import type { Lang } from "@/i18n/format";
import { digestOrNull } from "@/games/aoe4/aoe4world/digest-cache";
import { unitIconMap } from "@/games/aoe4/data/unit-icons";
import { FORMATS, TYPES, filterParams, hasGames, type HistoryFilter } from "@/games/aoe4/history/filters";
import type { HistoryRow } from "@/games/aoe4/history/load";
import type { CustomGame } from "@/games/aoe4/relic/custom-games";
import { CustomGameLine } from "./custom-games";
import { GameLegend } from "./game-meta";
import { GameRow } from "./game-row";

/**
 * The two choices above a history (Martin 23/12): kind of game, then number of players. Short, wrapped, so all of them
 * show without scrolling; a choice with no game is greyed. `keep` holds the other params of the address (an account).
 */
export async function HistoryFilters({ path, keep = {}, filter, counts, custom }: { path: string; keep?: Record<string, string | undefined>; filter: HistoryFilter; counts: Record<string, number>; custom: CustomGame[] }) {
  const t = await getTranslations("Aoe4GamesList");
  const href = (f: HistoryFilter) => withParams(path, keep, filterParams(f));
  return (
    <div>
      <FilterLinks
        wrap="always"
        label={t("typeLabel")}
        current={filter.type}
        items={TYPES.map((type) => ({ value: type, label: t(`type.${type}`), short: type === "custom" ? t("customShort") : undefined, href: href({ type, format: hasGames({ type, format: filter.format }, counts, custom) ? filter.format : "all" }), // Custom games never grey: the game's own service can be late, and the empty list says since when they are kept.
          disabled: type !== "custom" && !hasGames({ type, format: "all" }, counts, custom),
        }))}
      />
      <FilterLinks
        wrap="always"
        label={t("formatLabel")}
        current={filter.format}
        items={FORMATS.map((format) => ({ value: format, label: t(`format.${format}`), href: href({ type: filter.type, format }), disabled: !hasGames({ type: filter.type, format }, counts, custom) }))}
      />
    </div>
  );
}

/**
 * Rows that get their units and title. Several accounts and several ladders merge into one long list (up to 30 games of
 * each), and each digest not yet known is a 130 KB summary asked from aoe4world: only the top of the list reads them.
 */
const DIGESTED = 30;
/** Past this the rows show without their units; the reads go on and the next visit has them. */
const DIGEST_WAIT_MS = 2000;

/**
 * The rows of a history: ranked and quick games with their analysis link, custom games as plain lines. `digests` reads
 * each game's units and title (small, cached for days); without it the rows show at once, as a first paint.
 */
export async function HistoryRows({ rows, digests = true, names, initial = 10, customOnly = false }: { rows: HistoryRow[]; digests?: boolean; /** The choice is custom games alone: an empty list says since when they are kept. */ customOnly?: boolean; /** Several accounts in one list: the account's name on each row. */ names?: Map<number, string>; initial?: number }) {
  const [lang, t, tp, tg, icons, read] = await Promise.all([
    getLocale() as Promise<Lang>,
    getTranslations("Aoe4GamesList"),
    getTranslations("Aoe4Player"),
    getTranslations("Aoe4Game"),
    digests ? unitIconMap() : new Map<string, string>(),
    Promise.all(rows.map((r, i) => (digests && r.kind === "game" && i < DIGESTED ? digestOrNull(r.account, r.game.game_id, DIGEST_WAIT_MS) : null))),
  ]);
  if (rows.length === 0)
    return (
      <p className="py-4 text-sm text-muted-foreground">
        {t("none")} {customOnly && t("customNote")}
      </p>
    );
  const labels = { tag: t("customTag"), vs: tp("customVs"), win: tg("win"), loss: tg("loss"), winShort: tg("winShort"), lossShort: tg("lossShort") };
  const hasCustom = rows.some((r) => r.kind === "custom");
  return (
    <div>
      {rows.some((r) => r.kind === "game") && <GameLegend className="mb-2" />}
      <ShowMore
        initial={initial}
        className="flex flex-col gap-1.5"
        items={rows.map((r, i) =>
          r.kind === "game" ? (
            <GameRow key={r.game.game_id} href={`/aoe4/joueurs/${r.account}/parties/${r.game.game_id}`} game={r.game} me={r.me} digest={read[i]} icons={icons} account={r.account} accountName={names?.get(r.account)} />
          ) : (
            <CustomGameLine key={`c${r.game.id}`} game={r.game} id={r.account} lang={lang} labels={labels} />
          ),
        )}
      />
      {hasCustom && <p className="pt-2 text-xs text-muted-foreground">{t("customNote")}</p>}
    </div>
  );
}
