import type { Game, GamePlayer } from "@/games/aoe4/aoe4world/types";
import type { GameDigest } from "@/games/aoe4/analysis/game-digest";
import { digestOrNull } from "@/games/aoe4/aoe4world/digest-cache";
import { unitIconMap } from "@/games/aoe4/data/unit-icons";
import { GameRow } from "./game-row";
import { GameLegend } from "./game-meta";

export type Recent = { g: Game; me: GamePlayer | undefined }[];

export function GameRows({ id, recent, digests, icons = new Map() }: { id: number; recent: Recent; digests?: (GameDigest | null)[]; icons?: Map<string, string> }) {
  return (
    <div className="flex flex-col gap-1.5">
      {recent.length > 0 && <GameLegend className="mb-1" />}
      {recent.map(({ g, me }, i) => (
        <GameRow key={g.game_id} href={`/aoe4/joueurs/${id}/parties/${g.game_id}`} game={g} me={me} digest={digests?.[i] ?? null} icons={icons} account={id} />
      ))}
    </div>
  );
}

/** Each row's units, title and opening: small digests cached for days once read. */
export async function DigestedRows({ id, recent }: { id: number; recent: Recent }) {
  const [icons, digests] = await Promise.all([unitIconMap(), Promise.all(recent.map(({ g }) => digestOrNull(id, g.game_id)))]);
  return <GameRows id={id} recent={recent} digests={digests} icons={icons} />;
}

