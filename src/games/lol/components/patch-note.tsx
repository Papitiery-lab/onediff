import { getVersion, patchName } from "@/games/lol/data/ddragon";

/** "Patch 16.23 · Data Dragon" */
export async function PatchNote() {
  const v = await getVersion();
  return (
    <p className="text-sm text-muted-foreground">
      Patch {patchName(v)} ·{" "}
      <a href="https://developer.riotgames.com/docs/lol#data-dragon" className="hover:text-foreground hover:underline">
        Data Dragon
      </a>
    </p>
  );
}
