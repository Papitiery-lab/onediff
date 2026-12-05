import { getVersion, patchName } from "@/games/lol/data/ddragon";

/** "Patch 16.23, données Data Dragon (Riot Games)." */
export async function PatchNote() {
  const v = await getVersion();
  return (
    <p className="text-sm text-muted-foreground">
      Patch {patchName(v)}. Données officielles de Riot Games, en français, via{" "}
      <a href="https://developer.riotgames.com/docs/lol#data-dragon" className="text-brand-text hover:underline">
        Data Dragon
      </a>
      .
    </p>
  );
}
