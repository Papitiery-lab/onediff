/**
 * Every AoE IV map of the game's map list (Martin's captures of 22/12: 70 maps), with the game's own French name, aoe4world's
 * English name and id, and whether 1DIFF serves its thumbnail (public/aoe4/maps/<slug>.webp, cut from those captures).
 * Some thumbnails were partly hidden by the cursor in the captures (Martin will send better ones: re-cut them with
 * scripts/aoe4-maps/cut-thumbnails.py). Without thumb, the wiki icon shows, or a neutral tile (Ascension: hidden by a tooltip).
 * Types given by Martin on 22/12 (his lists of land, hybrid and naval maps).
 * Kept free of imports so maps.ts can read the names from here.
 */
export type MapKindAll = "land" | "hybrid" | "water";
/** retired: out of the choices (Martin, 22/12: Méga aléatoire), kept so older drafts and stats still name it. */
export type GameMap = { slug: string; en: string; fr: string; id: number; kind: MapKindAll; thumb?: true; retired?: true };

export const ALL_MAPS: GameMap[] = [
  { slug: "altai", en: "Altai", fr: "Altaï", id: 173365, kind: "land", thumb: true },
  { slug: "dry-arabia", en: "Dry Arabia", fr: "Arabie aride", id: 163361, kind: "land", thumb: true },
  { slug: "archipelago", en: "Archipelago", fr: "Archipel", id: 192989, kind: "water", thumb: true },
  { slug: "ascension", en: "Ascension", fr: "Ascension", id: 9005700, kind: "hybrid", thumb: true },
  { slug: "atacama", en: "Atacama", fr: "Atacama", id: 2138879, kind: "land", thumb: true },
  { slug: "boulder-bay", en: "Boulder Bay", fr: "Baie rocheuse", id: 201804, kind: "hybrid", thumb: true },
  { slug: "baltic", en: "Baltic", fr: "Balte", id: 193921, kind: "water", thumb: true },
  { slug: "hideout", en: "Hideout", fr: "Cachette", id: 2065165, kind: "land", thumb: true },
  { slug: "canal", en: "Canal", fr: "Canal", id: 2135364, kind: "hybrid", thumb: true },
  { slug: "canyon", en: "Canyon", fr: "Canyon", id: 174112, kind: "hybrid", thumb: true },
  { slug: "carmel", en: "Carmel", fr: "Carmélite", id: 9001488, kind: "land", thumb: true },
  { slug: "golden-pit", en: "Golden Pit", fr: "Carrière d'or", id: 2072090, kind: "land", thumb: true },
  { slug: "haywire", en: "Haywire", fr: "Chaotique", id: 2139404, kind: "land", thumb: true },
  { slug: "glade", en: "Glade", fr: "Clairière", id: 2139189, kind: "land", thumb: true },
  { slug: "mountain-clearing", en: "Mountain Clearing", fr: "Clairière de montagne", id: 2072218, kind: "land", thumb: true },
  { slug: "french-pass", en: "French Pass", fr: "Col français", id: 188353, kind: "land", thumb: true },
  { slug: "hill-and-dale", en: "Hill and Dale", fr: "Colline et vallée", id: 130029, kind: "land" },
  { slug: "confluence", en: "Confluence", fr: "Confluence", id: 181388, kind: "hybrid", thumb: true },
  { slug: "continental", en: "Continental", fr: "Continental", id: 2062395, kind: "water", thumb: true },
  { slug: "craters", en: "Craters", fr: "Cratères", id: 9000715, kind: "land", thumb: true },
  { slug: "fangs", en: "Fangs", fr: "Crocs rocheux", id: 9005634, kind: "land", thumb: true },
  { slug: "turtle-ridge", en: "Turtle Ridge", fr: "Crête de la Tortue", id: 2140247, kind: "land", thumb: true },
  { slug: "lakeside", en: "Lakeside", fr: "Côté lac", id: 9000266, kind: "hybrid", thumb: true },
  { slug: "dungeon", en: "Dungeon", fr: "Donjon", id: 9002945, kind: "land", thumb: true },
  { slug: "african-waters", en: "African Waters", fr: "Eaux africaines", id: 2062629, kind: "hybrid", thumb: true },
  { slug: "snake-river", en: "Snake River", fr: "Eaux serpentines", id: 9005553, kind: "hybrid", thumb: true },
  { slug: "cliffsanity", en: "Cliffsanity", fr: "Falaises balèzes", id: 9000728, kind: "land", thumb: true },
  { slug: "flankwoods", en: "Flankwoods", fr: "Flancbois", id: 2141342, kind: "land", thumb: true },
  { slug: "ancient-spires", en: "Ancient Spires", fr: "Flèches antiques", id: 176990, kind: "hybrid", thumb: true },
  { slug: "forts", en: "Forts", fr: "Forteresses", id: 2144484, kind: "land", thumb: true },
  { slug: "black-forest", en: "Black Forest", fr: "Forêt noire", id: 131388, kind: "land", thumb: true },
  { slug: "thickets", en: "Thickets", fr: "Fourrés", id: 2064642, kind: "water", thumb: true },
  { slug: "gorge", en: "Gorge", fr: "Gorge", id: 2135363, kind: "land", thumb: true },
  { slug: "highwoods", en: "Highwoods", fr: "Haut-bois", id: 9000134, kind: "land", thumb: true },
  { slug: "golden-heights", en: "Golden Heights", fr: "Hauteurs d'or", id: 2144958, kind: "hybrid", thumb: true },
  { slug: "mongolian-heights", en: "Mongolian Heights", fr: "Hauteurs mongoles", id: 131423, kind: "hybrid", thumb: true },
  { slug: "himeyama", en: "Himeyama", fr: "Himeyama", id: 2143821, kind: "land", thumb: true },
  { slug: "enlightened-horizon", en: "Enlightened Horizon", fr: "Horizon de lumière", id: 9002425, kind: "land", thumb: true },
  { slug: "the-pit", en: "The Pit", fr: "La fosse", id: 2064632, kind: "land", thumb: true },
  { slug: "hedgemaze", en: "Hedgemaze", fr: "Labyrinthe de haies", id: 9001439, kind: "land", thumb: true },
  { slug: "west-lake", en: "West Lake", fr: "Lac de l'Ouest", id: 9005803, kind: "hybrid", thumb: true },
  { slug: "shadow-lake", en: "Shadow Lake", fr: "Lac des ombres", id: 9000241, kind: "water", thumb: true },
  { slug: "mountain-lakes", en: "Mountain Lakes", fr: "Lacs de montagne", id: 2072173, kind: "hybrid", thumb: true },
  { slug: "danube-river", en: "Danube River", fr: "Le Danube", id: 201383, kind: "hybrid", thumb: true },
  { slug: "lipany", en: "Lipany", fr: "Lipany", id: 187793, kind: "land", thumb: true },
  { slug: "marshland", en: "Marshland", fr: "Marais", id: 2074335, kind: "hybrid" },
  { slug: "michi", en: "Michi", fr: "Michi", id: 9001986, kind: "land", thumb: true },
  { slug: "migration", en: "Migration", fr: "Migration", id: 2059808, kind: "water", thumb: true },
  { slug: "megarandom", en: "MegaRandom", fr: "Méga aléatoire", id: 180448, kind: "land", retired: true, thumb: true },
  { slug: "land-megarandom", en: "Land MegaRandom", fr: "Méga aléatoire (terrestre)", id: 2161651, kind: "land", thumb: true },
  { slug: "nagari", en: "Nagari", fr: "Nagari", id: 195467, kind: "hybrid", thumb: true },
  { slug: "mountain-pass", en: "Mountain Pass", fr: "Passage montagneux", id: 128523, kind: "land", thumb: true },
  { slug: "waterholes", en: "Waterholes", fr: "Points d'eau", id: 2064474, kind: "hybrid", thumb: true },
  { slug: "ocean-gateway", en: "Ocean Gateway", fr: "Portes de l'océan", id: 9002386, kind: "water", thumb: true },
  { slug: "prairie", en: "Prairie", fr: "Prairie", id: 2062628, kind: "land", thumb: true },
  { slug: "four-lakes", en: "Four Lakes", fr: "Quatre lacs", id: 2122003, kind: "hybrid", thumb: true },
  { slug: "relic-river", en: "Relic River", fr: "Rivière aux reliques", id: 5015032, kind: "hybrid", thumb: true },
  { slug: "rocky-river", en: "Rocky River", fr: "Rivière rocheuse", id: 2141179, kind: "hybrid", thumb: true },
  { slug: "rugged", en: "Rugged", fr: "Rocheux", id: 2072042, kind: "land", thumb: true },
  { slug: "king-of-the-hill", en: "King of the Hill", fr: "Roi de la colline", id: 177556, kind: "land", thumb: true },
  { slug: "socotra", en: "Socotra", fr: "Socotra", id: 5010004, kind: "hybrid", thumb: true },
  { slug: "wasteland", en: "Wasteland", fr: "Terre en friche", id: 9000242, kind: "land", thumb: true },
  { slug: "sunkenlands", en: "Sunkenlands", fr: "Terres englouties", id: 2145747, kind: "land" },
  { slug: "hidden-valley", en: "Hidden Valley", fr: "Vallée cachée", id: 2144600, kind: "land", thumb: true },
  { slug: "waterlanes", en: "Waterlanes", fr: "Voies de l'eau", id: 2145701, kind: "land", thumb: true },
  { slug: "high-view", en: "High View", fr: "Vue d'en haut", id: 127490, kind: "land", thumb: true },
  { slug: "wetlands", en: "Wetlands", fr: "Zones humides", id: 2059415, kind: "hybrid", thumb: true },
  { slug: "cliffside", en: "Cliffside", fr: "À flanc de falaise", id: 2129132, kind: "land", thumb: true },
  { slug: "forest-ponds", en: "Forest Ponds", fr: "Étangs forestiers", id: 2055970, kind: "hybrid", thumb: true },
  { slug: "volcanic-island", en: "Volcanic Island", fr: "Île volcanique", id: 2126576, kind: "water", thumb: true },
];

const BY_SLUG = new Map(ALL_MAPS.map((m) => [m.slug, m]));
const BY_NAME = new Map(ALL_MAPS.map((m) => [m.en.toLowerCase(), m]));
const BY_ID = new Map(ALL_MAPS.map((m) => [m.id, m]));
/** A map from its slug, its aoe4world English name or its aoe4world id. */
export const gameMap = (key: string | number | null | undefined): GameMap | null =>
  key === null || key === undefined ? null : typeof key === "number" ? BY_ID.get(key) ?? null : BY_SLUG.get(key) ?? BY_NAME.get(key.toLowerCase()) ?? null;

/** The thumbnail 1DIFF serves for a map, or null. */
export const mapThumb = (key: string | number | null | undefined): string | null => {
  const m = gameMap(key);
  return m?.thumb ? `/aoe4/maps/${m.slug}.webp` : null;
};
