import type { Game, GamePlayer } from "@/games/aoe4/aoe4world/types";
import type { GameDigest } from "@/games/aoe4/analysis/game-digest";
import { digestOrNull } from "@/games/aoe4/aoe4world/digest-cache";
import { unitIconMap } from "@/games/aoe4/data/unit-icons";
import { GameRow } from "./game-row";
import { GameLegend } from "./game-meta";
import { ShowMore } from "@/components/common/show-more";

export type Recent = { g: Game; me: GamePlayer | undefined }[];

export function GameRows({ id, recent, digests, icons = new Map(), initial }: { id: number; recent: Recent; digests?: (GameDigest | null)[]; icons?: Map<string, string>; /** Rows shown first; a "Show more" button adds 10 at a time (audit 22/12). */ initial?: number }) {
  const rows = recent.map(({ g, me }, i) => (
    <GameRow key={g.game_id} href={`/aoe4/joueurs/${id}/parties/${g.game_id}`} game={g} me={me} digest={digests?.[i] ?? null} icons={icons} account={id} />
  ));
  return (
    <div>
      {recent.length > 0 && <GameLegend className="mb-2" />}
      {initial ? <ShowMore items={rows} initial={initial} className="flex flex-col gap-1.5" /> : <div className="flex flex-col gap-1.5">{rows}</div>}
    </div>
  );
}

/** Each row's units, title and opening: small digests cached for days once read. */
export async function DigestedRows({ id, recent, initial }: { id: number; recent: Recent; initial?: number }) {
  const [icons, digests] = await Promise.all([unitIconMap(), Promise.all(recent.map(({ g }) => digestOrNull(id, g.game_id)))]);
  return <GameRows id={id} recent={recent} digests={digests} icons={icons} initial={initial} />;
}

