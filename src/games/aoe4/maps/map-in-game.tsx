import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import type { Lang } from "@/i18n/format";
import { mapSheet } from "./maps";
import { mapNotes } from "./notes";
import { MapTags, mapNoteText } from "./map-sheet-view";

/** Link to the map's sheet on the Maps tool, in the stats mode of a game of this size. */
export function mapSheetHref(mapId: number, teamSize: number): string {
  const mode = teamSize >= 2 && teamSize <= 4 ? `rm_${teamSize}v${teamSize}` : null;
  const q = new URLSearchParams({ ...(mode ? { mode } : {}), carte: String(mapId) });
  return `/aoe4/outils/cartes?${q}#carte-${mapId}`;
}

/**
 * The map of a game, read for one team: its key traits and what it means for these civilizations.
 * Nothing when the map has no sheet.
 */
export async function MapInGame({ map, civs, teamSize, lang }: { map: string; civs: string[]; teamSize: number; lang: Lang }) {
  const sheet = mapSheet(map);
  if (!sheet) return null;
  const t = await getTranslations("Aoe4Maps");
  const notes = mapNotes(sheet, civs, 4);
  return (
    <section className="space-y-3 rounded-xl border border-l-4 border-border border-l-info bg-card/60 p-4">
      <h2 className="text-lg font-semibold">{t("inGame", { map: sheet.name })}</h2>
      <MapTags t={t} map={sheet} />
      <p className="text-sm text-muted-foreground">{sheet.layout[lang]}</p>
      {notes.length > 0 && (
        <ul className="list-disc space-y-1 pl-5 text-sm">
          {notes.map((n) => (
            <li key={n.key}>{mapNoteText(t, n, lang)}</li>
          ))}
        </ul>
      )}
      <Link href={mapSheetHref(sheet.ids[0], teamSize)} className="inline-block text-sm font-medium text-info-text hover:underline">
        {t("openSheet")} →
      </Link>
    </section>
  );
}
