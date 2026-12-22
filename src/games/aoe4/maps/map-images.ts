import { gameMap, mapThumb } from "./all-maps";

// Map icons from the Age of Empires Series Wiki (ageofempires.fandom.com), read on 06/12/2026:
// the "Image" of each map's infobox, served by the wiki's image host at 320 px wide.
export const MAP_IMAGES: Record<string, string> = {
  "dry-arabia": "https://static.wikia.nocookie.net/ageofempires/images/0/0a/Dry_Arabia_icon_AoE4.png/revision/latest/scale-to-width-down/320?cb=20220216121253",
  "cliffside": "https://static.wikia.nocookie.net/ageofempires/images/9/99/AoE4_CliffsideIcon.png/revision/latest/scale-to-width-down/320?cb=20240731193149",
  "fangs": "https://static.wikia.nocookie.net/ageofempires/images/9/96/Fangs_icon_AoE4.webp/revision/latest/scale-to-width-down/320?cb=20260501052638",
  "golden-pit": "https://static.wikia.nocookie.net/ageofempires/images/2/2d/Rm_golden-pit.png/revision/latest/scale-to-width-down/320?cb=20250409055026",
  "highwoods": "https://static.wikia.nocookie.net/ageofempires/images/0/00/Highwoods_icon.png/revision/latest/scale-to-width-down/320?cb=20250504012402",
  "marshland": "https://static.wikia.nocookie.net/ageofempires/images/3/34/MapIcon-MarshlandAoE4.png/revision/latest/scale-to-width-down/320?cb=20230212040751",
  "king-of-the-hill": "https://static.wikia.nocookie.net/ageofempires/images/9/9e/King_of_the_Hill_icon_AoE4.png/revision/latest/scale-to-width-down/320?cb=20220216194623",
  "waterholes": "https://static.wikia.nocookie.net/ageofempires/images/7/77/AoE4_Waterholes.png/revision/latest/scale-to-width-down/320?cb=20221215000504",
  "archipelago": "https://static.wikia.nocookie.net/ageofempires/images/b/b3/Rm_archipelago.png/revision/latest/scale-to-width-down/320?cb=20240920075557",
  "lipany": "https://static.wikia.nocookie.net/ageofempires/images/2/2d/Lipany_icon_AoE4.png/revision/latest/scale-to-width-down/320?cb=20220216210952",
  "himeyama": "https://static.wikia.nocookie.net/ageofempires/images/f/f7/AOE4_HIMEYAMA_ICON.png/revision/latest/scale-to-width-down/320?cb=20240731192955",
  "the-pit": "https://static.wikia.nocookie.net/ageofempires/images/a/a6/MapIcon-ThePitAoE4.png/revision/latest/scale-to-width-down/320?cb=20221215000449",
  "atacama": "https://static.wikia.nocookie.net/ageofempires/images/a/af/Rm_atacama.png/revision/latest/scale-to-width-down/320?cb=20250409050223",
  "flankwoods": "https://static.wikia.nocookie.net/ageofempires/images/3/37/Flankwoods.png/revision/latest/scale-to-width-down/320?cb=20250504012402",
  "golden-heights": "https://static.wikia.nocookie.net/ageofempires/images/6/68/MapIcon-GoldenHeightsAoE4.png/revision/latest/scale-to-width-down/320?cb=20230613104558",
  "baltic": "https://static.wikia.nocookie.net/ageofempires/images/e/ef/Rm_baltic.png/revision/latest/scale-to-width-down/320?cb=20250409050241",
  "hill-and-dale": "https://static.wikia.nocookie.net/ageofempires/images/c/cd/Hill_and_Dale_icon_AoE4.png/revision/latest/scale-to-width-down/320?cb=20220216194242",
  "sunkenlands": "https://static.wikia.nocookie.net/ageofempires/images/2/20/Sunkenlands_icon.png/revision/latest/scale-to-width-down/320?cb=20250504012403",
  "relic-river": "https://static.wikia.nocookie.net/ageofempires/images/e/ea/Relic_river_icon.png/revision/latest/scale-to-width-down/320?cb=20250504012403",
  "snake-river": "https://static.wikia.nocookie.net/ageofempires/images/a/a1/Snake_River_icon_AoE_4.webp/revision/latest/scale-to-width-down/320?cb=20260503125418",
  "waterlanes": "https://static.wikia.nocookie.net/ageofempires/images/0/09/Waterlanes_icon.png/revision/latest/scale-to-width-down/320?cb=20250504012400",
  "mountain-clearing": "https://static.wikia.nocookie.net/ageofempires/images/0/09/AoE4_MountainClearing.png/revision/latest/scale-to-width-down/320?cb=20221215000414",
  "danube-river": "https://static.wikia.nocookie.net/ageofempires/images/8/8c/Danube_River_icon_AoE4.png/revision/latest/scale-to-width-down/320?cb=20220216121149",
  "continental": "https://static.wikia.nocookie.net/ageofempires/images/8/8c/Rm_continental.png/revision/latest/scale-to-width-down/320?cb=20250409054921",
  "gorge": "https://static.wikia.nocookie.net/ageofempires/images/7/74/AOE4_GORGE_ICON.png/revision/latest?cb=20240523111512",
  "altai": "https://static.wikia.nocookie.net/ageofempires/images/f/f7/Altai_icon_AoE4.png/revision/latest/scale-to-width-down/320?cb=20220214170140",
  "canal": "https://static.wikia.nocookie.net/ageofempires/images/1/11/Canal_icon_AoE4.png/revision/latest?cb=20240523125528",
};


/**
 * The picture of a map (slug, aoe4world name or id): 1DIFF's own thumbnail cut from the game's map list first, the wiki icon
 * otherwise (for the few thumbnails still hidden in the captures), null when there is neither.
 */
export function mapImage(key: string | number | null | undefined): string | null {
  const slug = gameMap(key)?.slug ?? (typeof key === "string" ? key : null);
  return mapThumb(key) ?? (slug ? MAP_IMAGES[slug] ?? null : null);
}
