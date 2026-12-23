import { getTranslations } from "next-intl/server";
import { getVersion, patchLabel, patchName } from "@/games/lol/data/ddragon";

/** "Patch 16.23 · Data Dragon" */
export async function PatchNote() {
  const v = await getVersion();
  const t = await getTranslations("Lol");
  return (
    <p className="text-sm text-muted-foreground">
      {t("patch", { patch: patchLabel(patchName(v)) })} ·{" "}
      <a href="https://developer.riotgames.com/docs/lol#data-dragon" className="hover:text-foreground hover:underline">
        Data Dragon
      </a>
    </p>
  );
}
