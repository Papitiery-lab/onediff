// How each ranked AoE IV map is built, for strategy: open or closed, where the gold and stone lie and
// how exposed they are, water, hills, sacred sites, trade posts, and the game plans it rewards.
//
// Maps are generated anew each game, and aoe4world gives no resource positions (only the replay file
// has them). What stays the same from one game to the next are the generation rules of each map:
// that is what these sheets describe, as tendencies and not as coordinates.
//
// Source: the Age of Empires Series Wiki (ageofempires.fandom.com, CC BY-SA), one page per map,
// which describes the map scripts (infobox counts, features, resources). Read on 06/12/2026, patch
// 17.1. The strategic reading (favours, tips) is 1DIFF's own, written from those facts.

export type Lang = "fr" | "en";
export type Txt = { fr: string; en: string };

export type MapKind = "land" | "hybrid" | "water";
export type Openness = "open" | "mixed" | "closed";
/** How easily a base closes with walls. */
export type Walls = "easy" | "medium" | "hard";
/** Gold beyond the first mine: near the town center, shared out, or in contested ground. */
export type Exposure = "safe" | "mixed" | "exposed";
export type Level = "low" | "normal" | "high";
/** Same values as the team tool's tempos (tools/teams.ts). */
export type Plan = "rush" | "pressure" | "fastCastle" | "boom";
export type Feature = "elevation" | "stealth" | "river" | "lake" | "naval" | "noTrade" | "wolves" | "centerHill";

export type MapSheet = {
  slug: string;
  /** Name as aoe4world spells it. */
  name: string;
  /** aoe4world map ids seen for this map. */
  ids: number[];
  kind: MapKind;
  openness: Openness;
  walls: Walls;
  gold: { exposure: Exposure; amount: Level };
  food: Level;
  wood: Level;
  sacredSites: string;
  tradePosts: string;
  features: Feature[];
  /** Plans the map rewards, and plans it makes harder. */
  favours: Plan[];
  hinders: Plan[];
  layout: Txt;
  /** Where gold and stone spawn. */
  resources: Txt;
  tips: Txt[];
  /** Team games: positions and roles. */
  team?: Txt;
  /** The wiki page is thin: the sheet says less. */
  partial?: boolean;
  source: string;
};

const wiki = (page: string) => `https://ageofempires.fandom.com/wiki/${page}`;

export const MAPS: MapSheet[] = [
  {
    slug: "dry-arabia",
    name: "Dry Arabia",
    ids: [163361],
    kind: "land",
    openness: "open",
    walls: "hard",
    gold: { exposure: "exposed", amount: "normal" },
    food: "normal",
    wood: "normal",
    sacredSites: "3",
    tradePosts: "2",
    features: ["stealth"],
    favours: ["rush", "pressure"],
    hinders: [],
    layout: {
      fr: "La carte de référence : plate, ouverte, sans eau ni falaise. Les équipes partent face à face sur un cercle, les 3 sites sacrés sont entre elles.",
      en: "The reference map: flat, open, no water or cliffs. Teams start facing each other on a circle, with the 3 sacred sites between them.",
    },
    resources: {
      fr: "Une petite mine d'or et une petite carrière de pierre sous le TC, une seconde de chaque un peu plus loin. Les grandes mines d'or sont vers le centre, entre les équipes ; les grandes carrières de pierre plutôt sur les bords.",
      en: "One small gold mine and one small stone outcrop under the town center, a second of each a bit further. Large gold mines sit toward the center, between the teams; large stone favours the map edges.",
    },
    tips: [
      { fr: "Rien ne bloque la cavalerie : les raids et les rushs y sont à leur meilleur.", en: "Nothing stops cavalry: raids and rushes are at their best here." },
      { fr: "La 2e mine d'or est hors de portée du TC : prévois une tour ou une palissade avant de la prendre.", en: "Your second gold mine is out of town center range: plan a tower or palisade before you take it." },
      { fr: "Les grandes mines du centre décident souvent le Château : garde une armée devant.", en: "The large central mines often decide Castle Age: keep an army in front of them." },
    ],
    team: {
      fr: "Positions en cercle : les flancs encaissent les premières attaques, la poche fait l'économie et le commerce vers le relais le plus sûr.",
      en: "Circle positions: flanks take the first hits, the pocket runs the economy and trades toward the safest post.",
    },
    source: wiki("Dry_Arabia"),
  },
  {
    slug: "cliffside",
    name: "Cliffside",
    ids: [2129132],
    kind: "land",
    openness: "mixed",
    walls: "hard",
    gold: { exposure: "exposed", amount: "normal" },
    food: "normal",
    wood: "normal",
    sacredSites: "3",
    tradePosts: "2",
    features: ["elevation", "stealth"],
    favours: ["pressure", "rush"],
    hinders: ["boom"],
    layout: {
      fr: "Une crête en zigzag coupe la carte d'un coin à l'autre, avec de nombreux passages. Les joueurs partent proches, de part et d'autre. Les 3 sites sacrés sont sur la crête.",
      en: "A zigzag ridge cuts the map corner to corner, with many passes. Players start close, one on each side. All 3 sacred sites sit on the ridge.",
    },
    resources: {
      fr: "Aucune grande mine : beaucoup de petites mines d'or et de pierre, regroupées autour et sur la crête. Deux moutons en plus près du TC.",
      en: "No large mines: many small gold and stone deposits, clustered around and on the ridge. Two extra sheep near the town center.",
    },
    tips: [
      { fr: "L'or est sur la ligne de front : celui qui tient la crête mine tranquille.", en: "The gold is on the front line: whoever holds the ridge mines in peace." },
      { fr: "Trop de passages pour tout murer : mise sur l'armée et les tours.", en: "Too many passes to wall everything: rely on army and towers." },
      { fr: "Petites forêts furtives à côté des passages : idéales pour les embuscades.", en: "Small stealth forests beside the passes: perfect for ambushes." },
    ],
    source: wiki("Cliffside"),
  },
  {
    slug: "fangs",
    name: "Fangs",
    ids: [9005634],
    kind: "land",
    openness: "mixed",
    walls: "medium",
    gold: { exposure: "mixed", amount: "high" },
    food: "normal",
    wood: "normal",
    sacredSites: "3",
    tradePosts: "2",
    features: ["elevation", "stealth", "wolves"],
    favours: ["pressure", "boom"],
    hinders: [],
    layout: {
      fr: "Une carte ouverte avec 1 à 4 montagnes, chacune entourée de forêt dense puis de forêt furtive avec une tanière de loups. Les sites sacrés sont sur une ligne entre les équipes. Une relique de plus que d'habitude.",
      en: "An open map with 1 to 4 mountains, each ringed by dense forest then stealth forest with a wolf den. Sacred sites lie on a line between the teams. One more relic than usual.",
    },
    resources: {
      fr: "Plus d'or que la normale : une grande mine par joueur près de chez lui, une autre en zone disputée. En échange, la mine de départ est minuscule. Pas de grand bois isolé : le gros du bois est autour des montagnes.",
      en: "More gold than usual: one large mine per player close to home, another in contested ground. In exchange, the starting mine is tiny. No large loose woodlines: most wood is around the mountains.",
    },
    tips: [
      { fr: "La mine de départ s'épuise vite : prépare tôt le passage à la grande mine proche.", en: "The starting mine runs out fast: plan your move to the nearby large mine early." },
      { fr: "Les forêts furtives autour des montagnes cachent des armées et des loups : éclaire avant de couper du bois.", en: "Stealth forests around the mountains hide armies and wolves: scout before cutting wood." },
      { fr: "Assez d'or pour les unités chères : chevaliers et hommes d'armes y sont à l'aise.", en: "Enough gold for expensive units: knights and men-at-arms do well." },
    ],
    source: wiki("Fangs"),
  },
  {
    slug: "golden-pit",
    name: "Golden Pit",
    ids: [2072090],
    kind: "land",
    openness: "open",
    walls: "medium",
    gold: { exposure: "exposed", amount: "high" },
    food: "high",
    wood: "normal",
    sacredSites: "2",
    tradePosts: "0",
    features: ["stealth", "noTrade"],
    favours: ["pressure", "fastCastle"],
    hinders: [],
    layout: {
      fr: "Une grande fosse au centre, entourée de forêt furtive, avec tous les joueurs autour. 2 sites sacrés, souvent de part et d'autre de la fosse. Aucun relais commercial.",
      en: "A large pit in the center, ringed by stealth forest, with every player around it. 2 sacred sites, often on opposite sides of the pit. No trade posts.",
    },
    resources: {
      fr: "Hors de chez toi, tout l'or est dans la fosse, en grandes mines. Chez toi : seulement 2 petites mines. Beaucoup de nourriture (cerfs, sangliers, baies) et une grande harde de cerfs près du TC.",
      en: "Away from home, all the gold is in the pit, in large mines. At home: only 2 small mines. Plenty of food (deer, boar, berries) and a large deer herd near the town center.",
    },
    tips: [
      { fr: "Pas de commerce : la fosse est ta seule source d'or durable. Prends-la et tiens-la avec tours ou donjon.", en: "No trade: the pit is your only lasting gold. Take it and hold it with towers or a keep." },
      { fr: "Tes 2 petites mines suffisent pour l'âge Féodal, pas pour la suite : sors au Château avec une armée.", en: "Your 2 small mines cover Feudal, not more: step out in Castle with an army." },
      { fr: "La forêt furtive autour de la fosse cache les armées : garde un éclaireur sur les entrées.", en: "The stealth forest around the pit hides armies: keep a scout on the entrances." },
    ],
    team: {
      fr: "Toute l'équipe finit par se battre pour la fosse : regroupez les armées plutôt que de défendre chacun chez soi.",
      en: "The whole team ends up fighting for the pit: group your armies instead of each defending at home.",
    },
    source: wiki("Golden_Pit"),
  },
  {
    slug: "highwoods",
    name: "Highwoods",
    ids: [9000134],
    kind: "land",
    openness: "closed",
    walls: "easy",
    gold: { exposure: "mixed", amount: "normal" },
    food: "normal",
    wood: "high",
    sacredSites: "3",
    tradePosts: "2",
    features: ["elevation", "stealth", "centerHill"],
    favours: ["boom", "fastCastle"],
    hinders: ["rush"],
    layout: {
      fr: "Chaque joueur part dans une clairière entourée de bois dense et furtif. Beaucoup de passages étroits, faciles à murer. Une colline au centre porte un site sacré ; les 2 autres sites et les relais sont dans des coins opposés, souvent derrière les équipes.",
      en: "Each player starts in a clearing surrounded by dense and stealth forest. Many narrow passes, easy to wall. A central hill holds one sacred site; the other 2 sites and the trade posts are in opposite corners, often behind the teams.",
    },
    resources: {
      fr: "2 grandes mines d'or et 3 petites par joueur, réparties entre les bois. La pierre est rare (il en apparaît souvent moins que prévu). Beaucoup de cerfs, aucune baie disputée.",
      en: "2 large and 3 small gold mines per player, spread between the woods. Stone is scarce (fewer outcrops often spawn than planned). Lots of deer, no contested berries.",
    },
    tips: [
      { fr: "Mure les passages tôt : tu peux faire 2 TC ou monter vite au Château en sécurité.", en: "Wall the passes early: you can go 2 town centers or a fast Castle safely." },
      { fr: "Les chemins sont longs et tordus : un rush de cavalerie perd beaucoup de temps.", en: "Paths are long and twisty: a cavalry rush loses a lot of time." },
      { fr: "Pierre rare : garde-la pour les monuments et les donjons utiles.", en: "Stone is scarce: save it for landmarks and the keeps that matter." },
    ],
    team: {
      fr: "Les relais et 2 sites sacrés peuvent tomber derrière ton équipe : un commerce protégé est souvent possible.",
      en: "Trade posts and 2 sacred sites can fall behind your team: protected trade is often possible.",
    },
    source: wiki("Highwoods"),
  },
  {
    slug: "marshland",
    name: "Marshland",
    ids: [2074335],
    kind: "land",
    openness: "mixed",
    walls: "medium",
    gold: { exposure: "exposed", amount: "normal" },
    food: "high",
    wood: "low",
    sacredSites: "3",
    tradePosts: "2",
    features: ["stealth", "lake"],
    favours: ["boom"],
    hinders: [],
    layout: {
      fr: "Beaucoup de forêt furtive : on voit mal. Un grand marais au centre entoure un site sacré ; 2 autres sites dans des coins opposés, les relais dans les 2 autres coins.",
      en: "Lots of stealth forest: vision is poor. A large central marsh surrounds one sacred site; 2 more sites in opposite corners, trade posts in the other 2 corners.",
    },
    resources: {
      fr: "Beaucoup de nourriture près de chez toi (4 grands buissons de baies, moutons, cerfs) et des poissons de rivage dans les mares. Seules les 2 mines de départ sont petites : les grandes mines d'or et de pierre sont réparties sur la carte. Le bois manque après les 3 bois de départ.",
      en: "Plenty of food near home (4 large berry patches, sheep, deer) and shore fish in the ponds. Only your 2 starting mines are small: large gold and stone are spread over the map. Wood runs short after your 3 starting woodlines.",
    },
    tips: [
      { fr: "Assez de nourriture pour un gros boom aux baies, sans fermes avant longtemps.", en: "Enough food for a big berry boom, with no farms for a long time." },
      { fr: "Le bois s'épuise : vise les forêts furtives tôt et place bien tes camps de bûcherons.", en: "Wood runs out: go for the stealth forests early and place your lumber camps well." },
      { fr: "Les grandes mines sont dehors : une tour sur ta 2e mine d'or évite les raids.", en: "Large mines are out in the open: a tower on your second gold prevents raids." },
    ],
    source: wiki("Marshland"),
  },
  {
    slug: "king-of-the-hill",
    name: "King of the Hill",
    ids: [177556],
    kind: "land",
    openness: "open",
    walls: "medium",
    gold: { exposure: "exposed", amount: "high" },
    food: "normal",
    wood: "low",
    sacredSites: "1",
    tradePosts: "0",
    features: ["elevation", "noTrade", "centerHill"],
    favours: ["pressure", "fastCastle"],
    hinders: [],
    layout: {
      fr: "Une montagne à deux étages de falaises au centre, avec un seul site sacré au sommet : le tenir lance tout de suite le compte à rebours de victoire. Tous les joueurs sont autour. Aucun relais. Une bande de forêt longe les bords.",
      en: "A two-tier cliff mountain in the center, with a single sacred site on top: holding it starts the victory countdown at once. Every player is around it. No trade posts. A band of forest runs along the edges.",
    },
    resources: {
      fr: "L'essentiel de l'or et de la pierre est sur la montagne, en grandes mines. Quelques petites mines autour. La nourriture est en bas, autour de la montagne. Petit bois de départ : ensuite, la bande de forêt du bord.",
      en: "Most gold and stone is on the mountain, in large mines. A few small mines around it. Food is below, around the mountain. Small starting woodline: after that, the forest band along the edge.",
    },
    tips: [
      { fr: "Le site sacré du sommet est une condition de victoire : ne le laisse jamais à l'adversaire.", en: "The summit sacred site wins the game: never leave it to your opponent." },
      { fr: "Pas de commerce : l'or durable est sur la colline. Monte avec une armée et un donjon.", en: "No trade: the lasting gold is on the hill. Go up with an army and a keep." },
      { fr: "Entre la falaise et le bord, la carte se mure bien : tu peux fermer ton coin.", en: "Between the cliff and the edge the map walls well: you can close off your corner." },
    ],
    source: wiki("King_of_the_Hill"),
  },
  {
    slug: "waterholes",
    name: "Waterholes",
    ids: [2064474],
    kind: "hybrid",
    openness: "open",
    walls: "hard",
    gold: { exposure: "exposed", amount: "normal" },
    food: "low",
    wood: "normal",
    sacredSites: "1 (1v1), 3",
    tradePosts: "2",
    features: ["lake"],
    favours: ["pressure"],
    hinders: [],
    layout: {
      fr: "Une carte de terre avec un petit lac par joueur, en alternance avec les points de départ. Un site sacré au centre (le seul en 1v1) ; en équipe, 2 de plus dans des coins.",
      en: "A land map with one small lake per player, alternating with the start positions. One sacred site in the center (the only one in 1v1); in team games, 2 more in corners.",
    },
    resources: {
      fr: "Peu de nourriture sur terre : aucune baie ni mouton en plus, seulement 4 petites hardes de cerfs au centre. Chaque lac a des poissons de rivage et 4 bancs en eau profonde. 2 petites mines d'or près de toi ; tout le reste est en grandes mines sur la carte.",
      en: "Little food on land: no extra berries or sheep, only 4 small deer herds in the center. Each lake has shore fish and 4 deep-water shoals. 2 small gold mines near you; everything else is large mines across the map.",
    },
    tips: [
      { fr: "Le lac est ta 2e source de nourriture : un port tôt, puis protège-le.", en: "The lake is your second food source: an early dock, then protect it." },
      { fr: "Prendre le lac de l'adversaire l'affame : c'est une cible prioritaire.", en: "Taking your opponent's lake starves them: make it a priority target." },
      { fr: "Grandes mines dehors : sécurise ta 3e source d'or avant le Château.", en: "Large mines out in the open: secure your third gold source before Castle." },
    ],
    source: wiki("Waterholes"),
  },
  {
    slug: "archipelago",
    name: "Archipelago",
    ids: [192989],
    kind: "water",
    openness: "closed",
    walls: "easy",
    gold: { exposure: "safe", amount: "normal" },
    food: "normal",
    wood: "normal",
    sacredSites: "2",
    tradePosts: "1-3",
    features: ["naval"],
    favours: ["boom"],
    hinders: ["rush"],
    layout: {
      fr: "Une île par joueur et des îles neutres, avec beaucoup de mer. Les 2 sites sacrés et les relais de côte sont sur les îles neutres.",
      en: "One island per player plus neutral islands, with plenty of sea. The 2 sacred sites and coastal trade posts are on the neutral islands.",
    },
    resources: {
      fr: "Sur ton île : 2 grandes mines d'or, 1 petite et 1 grande carrière de pierre. Le reste est sur les îles neutres, souvent boisées. Poisson à volonté en eau profonde.",
      en: "On your island: 2 large and 1 small gold mine, and 1 large stone outcrop. The rest is on the neutral islands, often wooded. Unlimited deep-water fish.",
    },
    tips: [
      { fr: "Sans flotte, pas de partie : ports et bateaux de pêche dès le début.", en: "No fleet, no game: docks and fishing boats from the start." },
      { fr: "Ton or est sur ton île : il ne craint que les navires, protège ta côte.", en: "Your gold is on your island: only ships threaten it, so guard your shore." },
    ],
    source: wiki("Archipelago"),
  },
  {
    slug: "lipany",
    name: "Lipany",
    ids: [187793],
    kind: "land",
    openness: "mixed",
    walls: "medium",
    gold: { exposure: "exposed", amount: "normal" },
    food: "high",
    wood: "normal",
    sacredSites: "3",
    tradePosts: "2",
    features: ["elevation", "stealth"],
    favours: ["boom", "pressure"],
    hinders: [],
    layout: {
      fr: "Comme Dry Arabia, avec des falaises placées au hasard et plus de baies. Selon la partie, presque rien ne bloque, ou de longues falaises ferment une partie de la carte.",
      en: "Like Dry Arabia, with randomly placed cliffs and more berries. Depending on the game, almost nothing blocks, or long cliffs close off part of the map.",
    },
    resources: {
      fr: "Même répartition que Dry Arabia (grandes mines d'or vers le centre), avec beaucoup plus de buissons de baies et des bois en plus.",
      en: "Same layout as Dry Arabia (large gold toward the center), with many more berry bushes and extra woodlines.",
    },
    tips: [
      { fr: "Les civs bonnes sur les baies (Abbassides, Sultanat de Delhi, Byzantins) y sont à l'aise.", en: "Civs good at berries (Abbasid, Delhi Sultanate, Byzantines) do well here." },
      { fr: "Repère vite les falaises : elles servent de murs gratuits.", en: "Spot the cliffs quickly: they work as free walls." },
    ],
    source: wiki("Lipany"),
  },
  {
    slug: "himeyama",
    name: "Himeyama",
    ids: [2143821],
    kind: "land",
    openness: "open",
    walls: "hard",
    gold: { exposure: "exposed", amount: "low" },
    food: "normal",
    wood: "low",
    sacredSites: "2",
    tradePosts: "2 (1v1), 4",
    features: ["elevation", "lake"],
    favours: ["pressure"],
    hinders: ["boom"],
    layout: {
      fr: "Chaque joueur part sur une colline ouverte, autour d'une petite mare centrale. 2 sites sacrés de part et d'autre de la mare. En équipe, un relais dans chaque coin.",
      en: "Each player starts on an open hill, around a small central pond. 2 sacred sites on opposite sides of the pond. In team games, a trade post in each corner.",
    },
    resources: {
      fr: "Peu d'or et de pierre, uniquement en petites mines. Ta colline en a 2 de chaque, mais pas toutes à portée du TC. La mare n'a que quelques poissons. Le bois est surtout sur les bords.",
      en: "Little gold and stone, only small deposits. Your hill has 2 of each, not all in town center range. The pond only has a few fish. Wood is mostly at the edges.",
    },
    tips: [
      { fr: "L'or manque vite : le commerce (en équipe) et les sites sacrés comptent double.", en: "Gold runs short fast: trade (in team games) and sacred sites count double." },
      { fr: "Collines ouvertes, dures à murer : une armée tôt protège mieux que des murs.", en: "Open hills, hard to wall: an early army protects better than walls." },
    ],
    source: wiki("Himeyama"),
  },
  {
    slug: "the-pit",
    name: "The Pit",
    ids: [2064632],
    kind: "land",
    openness: "mixed",
    walls: "medium",
    gold: { exposure: "exposed", amount: "normal" },
    food: "normal",
    wood: "low",
    sacredSites: "3",
    tradePosts: "2",
    features: ["elevation", "stealth"],
    favours: ["pressure"],
    hinders: [],
    layout: {
      fr: "Une vallée centrale bordée de falaises coupe le milieu en trois. Deux collines dans des coins, accessibles par le côté ; les relais dans les deux autres coins. Les équipes partent en ligne, une forêt dans le dos.",
      en: "A central valley lined with cliffs splits the middle in three. Two hills in corners, reached from the side; trade posts in the other two corners. Teams start in a line, with a forest at their back.",
    },
    resources: {
      fr: "Les grandes mines sont sur les collines des coins et dans la vallée centrale. Le bois de dos est souvent hors de portée du TC : un petit bois de départ en plus.",
      en: "Large mines are on the corner hills and in the central valley. The back woodline is often out of town center range: there's an extra small starting woodline.",
    },
    tips: [
      { fr: "Les collines des coins sont riches et défendables : un avant-poste y paie vite.", en: "The corner hills are rich and defensible: an outpost there pays off fast." },
      { fr: "Le bois de dos est exposé : protège tes bûcherons quand tu y passes.", en: "The back woodline is exposed: protect your lumberjacks when you move there." },
    ],
    source: wiki("The_Pit"),
  },
  {
    slug: "atacama",
    name: "Atacama",
    ids: [2138879],
    kind: "land",
    openness: "open",
    walls: "hard",
    gold: { exposure: "exposed", amount: "low" },
    food: "normal",
    wood: "low",
    sacredSites: "2",
    tradePosts: "2",
    features: [],
    favours: ["rush", "pressure"],
    hinders: ["boom"],
    layout: {
      fr: "Une carte ouverte avec une grande forêt au centre et presque rien d'autre. Les 2 sites sacrés sont entre les équipes.",
      en: "An open map with a large central forest and little else. The 2 sacred sites are between the teams.",
    },
    resources: {
      fr: "Le bois est rare hors de la forêt centrale. Aucune grande mine : l'or est en petites mines, et la 2e mine est plus loin que d'habitude. Une harde de cerfs sous le TC.",
      en: "Wood is scarce outside the central forest. No large mines: gold comes in small deposits, and your second mine is further than usual. A deer herd under the town center.",
    },
    tips: [
      { fr: "La forêt centrale devient vite disputée : prévois ton bois de l'âge Féodal.", en: "The central forest gets contested quickly: plan your Feudal wood." },
      { fr: "Ouverte et pauvre : frapper tôt paie plus qu'un long boom.", en: "Open and poor: hitting early pays more than a long boom." },
    ],
    source: wiki("Atacama"),
  },
  {
    slug: "flankwoods",
    name: "Flankwoods",
    ids: [2141342],
    kind: "land",
    openness: "mixed",
    walls: "medium",
    gold: { exposure: "exposed", amount: "normal" },
    food: "normal",
    wood: "high",
    sacredSites: "2",
    tradePosts: "1",
    features: ["elevation", "stealth"],
    favours: ["pressure", "fastCastle"],
    hinders: [],
    layout: {
      fr: "Deux larges bandes de forêt furtive longent deux bords. Au centre, un plateau entouré de falaises porte presque tout : les 2 sites sacrés, le seul relais et la plupart des reliques. Les joueurs partent de chaque côté du plateau.",
      en: "Two wide bands of stealth forest run along two edges. In the center, a cliff-lined plateau holds nearly everything: the 2 sacred sites, the only trade post and most relics. Players start on each side of the plateau.",
    },
    resources: {
      fr: "Derrière ton TC : une mine d'or minuscule et une petite carrière. Le reste (grandes mines, sangliers nombreux) est serré sur le plateau ou dans les coins près de la forêt.",
      en: "Behind your town center: a tiny gold mine and a small stone outcrop. The rest (large mines, many boar) is packed on the plateau or in corners by the forest.",
    },
    tips: [
      { fr: "Le plateau décide la partie : sites sacrés, relais et or y sont.", en: "The plateau decides the game: sacred sites, trade and gold are all there." },
      { fr: "La forêt furtive des flancs permet de contourner : garde un œil sur tes côtés.", en: "The flank stealth forest lets armies go around: watch your sides." },
    ],
    team: {
      fr: "En 3v3 et 4v4, les poches partent un peu en retrait : idéales pour le boom et le commerce.",
      en: "In 3v3 and 4v4, pockets start a bit further back: ideal for booming and trade.",
    },
    source: wiki("Flankwoods"),
  },
  {
    slug: "golden-heights",
    name: "Golden Heights",
    ids: [2144958],
    kind: "hybrid",
    openness: "mixed",
    walls: "medium",
    gold: { exposure: "exposed", amount: "high" },
    food: "normal",
    wood: "high",
    sacredSites: "2",
    tradePosts: "1",
    features: ["elevation", "stealth", "lake"],
    favours: ["pressure"],
    hinders: [],
    layout: {
      fr: "Un petit lac dans un coin, un plateau riche au milieu et une dépression le long de deux bords, séparée par une falaise en L. En 1v1, les deux joueurs partent dans la dépression, proches l'un de l'autre. Un seul relais.",
      en: "A small lake in one corner, a rich plateau in the middle and a depression along two edges, behind an L-shaped cliff. In 1v1, both players start in the depression, close together. Only one trade post.",
    },
    resources: {
      fr: "Tout l'or (sauf 1 ou 2 petites mines de départ) est groupé au centre du plateau. La pierre est sur les bords. Le lac n'a que quelques bancs de poissons.",
      en: "All the gold (except 1 or 2 small starting mines) is grouped in the center of the plateau. Stone is on the edges. The lake only has a few fish shoals.",
    },
    tips: [
      { fr: "Le centre du plateau est la mine d'or de la partie : prends-le avec une armée.", en: "The plateau center is the game's gold mine: take it with an army." },
      { fr: "Peu de poissons : un gros investissement naval rapporte peu.", en: "Few fish: a big naval investment pays little." },
    ],
    source: wiki("Golden_Heights"),
  },
  {
    slug: "baltic",
    name: "Baltic",
    ids: [193921],
    kind: "hybrid",
    openness: "open",
    walls: "medium",
    gold: { exposure: "mixed", amount: "high" },
    food: "high",
    wood: "high",
    sacredSites: "2",
    tradePosts: "2 + 2",
    features: ["naval", "stealth"],
    favours: ["boom"],
    hinders: [],
    layout: {
      fr: "Une grande mer au centre et un anneau de terre plate autour. Les équipes partent de chaque côté de la mer : par terre, le trajet est long. 2 relais dans des coins et 2 relais de côte.",
      en: "A large central sea with a ring of flat land around it. Teams start on opposite sides of the sea: the land route is long. 2 trade posts in corners and 2 coastal ones.",
    },
    resources: {
      fr: "Poissons en abondance. Un peu plus d'or que la normale, avec des grandes mines entre les équipes et sur les bords. Une grande carrière de pierre près de chaque joueur.",
      en: "Plenty of fish. Slightly more gold than usual, with large mines between the teams and on the edges. A large stone outcrop near each player.",
    },
    tips: [
      { fr: "La mer est le chemin le plus court : qui la tient pêche et harcèle.", en: "The sea is the shortest route: whoever holds it fishes and harasses." },
      { fr: "Par terre, les attaques arrivent tard : un boom à la pêche est sûr si ta flotte tient.", en: "Land attacks arrive late: a fishing boom is safe as long as your fleet holds." },
    ],
    source: wiki("Baltic"),
  },
  {
    slug: "hill-and-dale",
    name: "Hill and Dale",
    ids: [130029],
    kind: "land",
    openness: "closed",
    walls: "easy",
    gold: { exposure: "exposed", amount: "high" },
    food: "high",
    wood: "normal",
    sacredSites: "3",
    tradePosts: "2",
    features: ["elevation", "stealth"],
    favours: ["boom", "fastCastle"],
    hinders: ["rush"],
    layout: {
      fr: "La carte fermée de référence : chaque équipe part sur un plateau surélevé, avec peu d'entrées, faciles à murer. La vallée entre les plateaux contient tout le reste : les 3 sites sacrés, les 2 relais et les reliques.",
      en: "The reference closed map: each team starts on a raised plateau with few, easily walled entrances. The valley between the plateaus holds everything else: the 3 sacred sites, the 2 trade posts and the relics.",
    },
    resources: {
      fr: "Sur le plateau : une seule petite mine d'or et une petite carrière, des moutons, une harde de cerfs. La vallée est l'une des plus riches en or du jeu (beaucoup de grandes mines) et en baies.",
      en: "On the plateau: a single small gold mine and stone outcrop, sheep, a deer herd. The valley is among the richest in gold of the game (many large mines) and in berries.",
    },
    tips: [
      { fr: "Mure les entrées et fais ton boom ou ton Château rapide en paix.", en: "Wall the entrances and boom or go fast Castle in peace." },
      { fr: "Ton or de plateau ne dure pas : il faudra descendre dans la vallée. Fais-le avec une armée.", en: "Your plateau gold won't last: you'll have to go down to the valley. Do it with an army." },
      { fr: "Rusher contre des murs coûte cher : vise plutôt les mineurs dans la vallée.", en: "Rushing into walls is costly: hit the miners in the valley instead." },
    ],
    team: {
      fr: "Toute l'équipe partage le plateau : un joueur peut garder les entrées pendant que les autres font l'économie.",
      en: "The whole team shares the plateau: one player can guard the entrances while the others build the economy.",
    },
    source: wiki("Hill_and_Dale"),
  },
  {
    slug: "sunkenlands",
    name: "Sunkenlands",
    ids: [2145747],
    kind: "land",
    openness: "open",
    walls: "hard",
    gold: { exposure: "exposed", amount: "normal" },
    food: "high",
    wood: "normal",
    sacredSites: "2",
    tradePosts: "2",
    features: ["stealth"],
    favours: ["pressure", "boom"],
    hinders: [],
    layout: {
      fr: "Une variante ouverte de Dry Arabia. Les équipes partent dans deux coins opposés, dans des cuvettes ; les places sont assez aléatoires, certains joueurs sont plus proches de l'ennemi. Les deux autres coins ont des cratères riches en nourriture. Relais et sites sacrés sont sur l'axe central.",
      en: "An open take on Dry Arabia. Teams start in two opposite corners, in shallow craters; positions are fairly random, some players start closer to the enemy. The other two corners hold food-rich craters. Trade posts and sacred sites are on the central axis.",
    },
    resources: {
      fr: "2 mines d'or minuscules au départ (pas de petites). Les cratères des coins ont baies, sanglier et cerfs, parfois des grandes mines. Le reste de l'or est réparti sur la carte.",
      en: "2 tiny starting gold mines (instead of small ones). The corner craters have berries, boar and deer, sometimes large mines. The rest of the gold is spread across the map.",
    },
    tips: [
      { fr: "L'or de départ est minuscule : prépare tôt ta 2e mine, elle sera dehors.", en: "Starting gold is tiny: plan your second mine early, it'll be in the open." },
      { fr: "Les cratères des coins sont une réserve de nourriture : prends celui de ton côté.", en: "The corner craters are a food reserve: take the one on your side." },
    ],
    team: {
      fr: "Les places sont inégales : le joueur le plus proche de l'ennemi joue le flanc, même s'il n'est pas au bout.",
      en: "Positions are uneven: the player closest to the enemy plays flank, even if not at the end.",
    },
    source: wiki("Sunkenlands"),
  },
  {
    slug: "relic-river",
    name: "Relic River",
    ids: [5015032],
    kind: "hybrid",
    openness: "mixed",
    walls: "medium",
    gold: { exposure: "exposed", amount: "normal" },
    food: "normal",
    wood: "normal",
    sacredSites: "3",
    tradePosts: "2",
    features: ["river", "elevation", "stealth"],
    favours: ["pressure"],
    hinders: [],
    layout: {
      fr: "Une rivière peu profonde, avec des chutes, coupe la carte du nord au sud. Toutes les reliques et les sites sacrés sont sur ses berges. Les équipes partent en bas, de chaque côté de la rivière.",
      en: "A shallow river with waterfalls cuts the map north to south. All relics and sacred sites sit on its banks. Teams start at the bottom, one on each side of the river.",
    },
    resources: {
      fr: "3 grandes mines d'or le long de la rivière (en haut, au milieu, en bas) et des petites mines partout. La pierre est surtout en haut de la carte. Poissons de rivage dans la rivière.",
      en: "3 large gold mines along the river (top, middle, bottom) and small mines everywhere. Stone is mostly at the top of the map. Shore fish in the river.",
    },
    tips: [
      { fr: "Reliques et sites sacrés sur la rivière : les moines et le contrôle de la berge paient.", en: "Relics and sacred sites on the river: monks and bank control pay off." },
      { fr: "La rivière se traverse à pied : ce n'est pas une protection.", en: "The river is walkable: it is no protection." },
    ],
    source: wiki("Relic_River"),
  },
  {
    slug: "snake-river",
    name: "Snake River",
    ids: [9005553],
    kind: "hybrid",
    openness: "mixed",
    walls: "medium",
    gold: { exposure: "mixed", amount: "normal" },
    food: "normal",
    wood: "normal",
    sacredSites: "3",
    tradePosts: "–",
    features: ["river", "stealth"],
    favours: ["boom"],
    hinders: [],
    layout: {
      fr: "Une rivière serpente autour des équipes : elle protège les bases et donne du poisson. Des gués permettent de traverser, avec un passage de plus vers le centre sur les grandes cartes.",
      en: "A river snakes around the teams: it shields the bases and provides fish. Fords let you cross, with an extra crossing toward the center on larger maps.",
    },
    resources: {
      fr: "Les détails de génération ne sont pas documentés. La rivière donne du poisson, et de la forêt furtive borde ses rives au centre.",
      en: "Generation details aren't documented. The river provides fish, and stealth forest lines its banks in the center.",
    },
    tips: [
      { fr: "Tiens les gués : ils sont les seuls chemins vers ta base.", en: "Hold the fords: they're the only ways into your base." },
      { fr: "La rivière nourrit : un port tôt soutient le boom.", en: "The river feeds you: an early dock supports the boom." },
    ],
    partial: true,
    source: wiki("Snake_River"),
  },
  {
    slug: "waterlanes",
    name: "Waterlanes",
    ids: [2145701],
    kind: "hybrid",
    openness: "open",
    walls: "hard",
    gold: { exposure: "exposed", amount: "normal" },
    food: "normal",
    wood: "normal",
    sacredSites: "2-4",
    tradePosts: "2-6",
    features: ["river", "naval"],
    favours: ["rush", "pressure"],
    hinders: [],
    layout: {
      fr: "En équipe, chaque joueur a son couloir face à un adversaire, séparé de ses alliés par des rivières : la partie devient une série de 1v1. Chaque couloir a son site sacré et 3 reliques. En 1v1, les sites sacrés sont sur des couloirs latéraux, accessibles seulement par bateau.",
      en: "In team games each player gets a lane facing one opponent, cut off from allies by rivers: the game becomes a set of 1v1s. Each lane has its own sacred site and 3 relics. In 1v1, the sacred sites sit on side lanes reachable only by boat.",
    },
    resources: {
      fr: "Chaque couloir a les mêmes ressources : une grande mine d'or et une grande carrière entre toi et le site sacré, plus une harde de cerfs près du TC.",
      en: "Every lane has the same resources: one large gold mine and one large stone outcrop between you and the sacred site, plus a deer herd near the town center.",
    },
    tips: [
      { fr: "Ton allié ne peut pas venir à pied : gagne ton couloir seul.", en: "Your ally can't walk over to help: win your lane on your own." },
      { fr: "La grande mine du couloir est sur le chemin de l'adversaire : défends-la.", en: "The lane's large mine is on your opponent's path: defend it." },
      { fr: "Les bateaux relient les couloirs : une flotte aide un allié en difficulté.", en: "Boats link the lanes: a fleet helps an ally in trouble." },
    ],
    team: {
      fr: "Choisissez des civs qui gagnent leurs 1v1 : les duos qui se complètent comptent moins ici.",
      en: "Pick civs that win their 1v1: complementary pairs matter less here.",
    },
    source: wiki("Waterlanes"),
  },
  {
    slug: "mountain-clearing",
    name: "Mountain Clearing",
    ids: [2072218],
    kind: "land",
    openness: "open",
    walls: "hard",
    gold: { exposure: "exposed", amount: "low" },
    food: "normal",
    wood: "high",
    sacredSites: "1-3",
    tradePosts: "0",
    features: ["noTrade"],
    favours: ["rush", "pressure"],
    hinders: ["boom"],
    layout: {
      fr: "Une petite arène fermée par des montagnes : tout le monde part proche, autour du centre. 1 à 3 sites sacrés serrés au milieu. Aucun relais.",
      en: "A small arena walled in by mountains: everyone starts close, around the center. 1 to 3 sacred sites packed in the middle. No trade posts.",
    },
    resources: {
      fr: "Seulement des petites mines : une d'or et une de pierre derrière toi, les autres vers le centre. Tout le bois est sur les bords, derrière les bases.",
      en: "Small deposits only: one gold and one stone behind you, the others toward the center. All the wood is on the edges, behind the bases.",
    },
    tips: [
      { fr: "Carte courte et agressive : prépare-toi à te battre dès l'âge Féodal.", en: "Short, aggressive map: be ready to fight from Feudal." },
      { fr: "Peu d'or et pas de commerce : les sites sacrés du centre comptent beaucoup.", en: "Little gold and no trade: the central sacred sites matter a lot." },
    ],
    source: wiki("Mountain_Clearing"),
  },
  {
    slug: "danube-river",
    name: "Danube River",
    ids: [201383],
    kind: "hybrid",
    openness: "mixed",
    walls: "medium",
    gold: { exposure: "mixed", amount: "normal" },
    food: "normal",
    wood: "high",
    sacredSites: "2",
    tradePosts: "2",
    features: ["river", "elevation", "stealth"],
    favours: ["boom"],
    hinders: [],
    layout: {
      fr: "Une rivière en U sépare les équipes et enferme une zone riche en forêt furtive et en ressources, avec un site sacré. Deux gués et un pont en bois destructible. L'autre site sacré est sur une hauteur, en face.",
      en: "A U-shaped river splits the teams and encloses an area rich in stealth forest and resources, with one sacred site. Two fords and a destructible wooden bridge. The other sacred site is on high ground opposite.",
    },
    resources: {
      fr: "Beaucoup de bois. Les ressources de la zone enclose varient selon la forêt furtive. Poisson de rivage sûr : le pont bloque les navires ennemis.",
      en: "Lots of wood. Resources in the enclosed area vary with the stealth forest. Safe shore fish: the bridge blocks enemy ships.",
    },
    tips: [
      { fr: "La zone enclose est le trésor de la carte : prends les gués.", en: "The enclosed area is the map's treasure: take the fords." },
      { fr: "Le poisson de rivière est sûr : de quoi soutenir un boom.", en: "River fish is safe: enough to support a boom." },
    ],
    source: wiki("Danube_River"),
  },
  {
    slug: "continental",
    name: "Continental",
    ids: [2062395],
    kind: "hybrid",
    openness: "open",
    walls: "hard",
    gold: { exposure: "mixed", amount: "normal" },
    food: "high",
    wood: "normal",
    sacredSites: "3",
    tradePosts: "3",
    features: ["naval", "stealth"],
    favours: ["boom"],
    hinders: [],
    layout: {
      fr: "Une grande île ronde au centre, entourée d'une mer étroite, et 4 petites îles dans les coins avec 2 reliques chacune. Les joueurs partent près de la côte. 3 sites sacrés et 3 relais de côte alternent le long du rivage.",
      en: "A large round central island ringed by a narrow sea, and 4 small corner islands with 2 relics each. Players start near the coast. 3 sacred sites and 3 coastal trade posts alternate along the shore.",
    },
    resources: {
      fr: "Beaucoup de poisson et de chasse, mais peu de baies et de moutons. Par joueur : 1 grande et 3 petites mines d'or, 1 grande et 2 petites carrières.",
      en: "Plenty of fish and hunt, but few berries and sheep. Per player: 1 large and 3 small gold mines, 1 large and 2 small stone outcrops.",
    },
    tips: [
      { fr: "Les reliques sont sur les îles : il faut des bateaux pour les ramener.", en: "Relics are on the islands: you need boats to bring them back." },
      { fr: "Sites sacrés et relais sont sur la côte : une flotte peut les menacer.", en: "Sacred sites and trade posts are on the coast: a fleet can threaten them." },
    ],
    source: wiki("Continental"),
  },
  {
    slug: "gorge",
    name: "Gorge",
    ids: [2135363],
    kind: "land",
    openness: "open",
    walls: "medium",
    gold: { exposure: "exposed", amount: "high" },
    food: "high",
    wood: "normal",
    sacredSites: "3",
    tradePosts: "2",
    features: ["elevation", "stealth"],
    favours: ["pressure", "rush"],
    hinders: [],
    layout: {
      fr: "Une gorge ouverte traverse la carte : les joueurs y partent en ligne, chaque coéquipier devant le précédent. Au centre, un étranglement se ferme facilement. Les côtés sont des plateaux surélevés, riches en ressources, avec de petites forêts furtives. Un site sacré dans la gorge, un sur chaque plateau.",
      en: "An open gorge runs across the map: players start in a line inside it, each teammate in front of the last. A choke point in the middle is easy to close. The sides are raised plateaus, rich in resources, with small stealth forests. One sacred site in the gorge, one on each plateau.",
    },
    resources: {
      fr: "En équipe, une grande mine d'or partagée entre chaque TC et 9 moutons de départ au lieu de 4 à 7. Le reste de l'or, de la pierre, des sangliers et des petites forêts est sur les plateaux. Une grande forêt derrière chaque équipe.",
      en: "In team games, a large shared gold vein between each town center and 9 starting sheep instead of 4 to 7. The rest of the gold, stone, boars and small woods sit on the plateaus. One large woodline behind each team.",
    },
    tips: [
      { fr: "En 4v4, les deux joueurs de devant partent presque collés : attends-toi à un rush dès les premières minutes.", en: "In 4v4, the two front players start almost side by side: expect a rush in the first minutes." },
      { fr: "L'or partagé entre coéquipiers se défend à deux : construisez vos tours ensemble.", en: "Gold shared between teammates is defended together: build your towers as a pair." },
      { fr: "Les plateaux donnent la hauteur et les ressources : celui qui les tient gagne le Château.", en: "The plateaus give height and resources: whoever holds them wins Castle Age." },
    ],
    team: {
      fr: "Les joueurs de devant encaissent tout : ils jouent défensif et murent l'étranglement, ceux de derrière font l'économie et prennent les plateaux.",
      en: "Front players take every hit: they play defensive and wall the choke, back players run the economy and take the plateaus.",
    },
    source: wiki("Gorge"),
  },
  {
    slug: "altai",
    name: "Altai",
    ids: [173365],
    kind: "land",
    openness: "closed",
    walls: "easy",
    gold: { exposure: "mixed", amount: "normal" },
    food: "normal",
    wood: "high",
    sacredSites: "3",
    tradePosts: "2",
    features: ["elevation"],
    favours: ["fastCastle", "boom"],
    hinders: ["rush"],
    layout: {
      fr: "Deux chaînes de montagnes parallèles coupent la carte en trois couloirs : un large au centre, où partent les joueurs, et deux étroits sur les bords. Quelques passages les relient, toujours derrière les bases et vers le milieu. Un site sacré par couloir, deux ruines oubliées dans des coins opposés.",
      en: "Two parallel mountain ranges split the map into three lanes: a wide central one, where players start, and two narrow ones on the edges. A few passes link them, always behind the bases and toward the middle. One sacred site per lane, two Forgotten Ruins in opposite corners.",
    },
    resources: {
      fr: "Une grande harde de cerfs près de chaque TC et deux grandes forêts par joueur. Les grandes mines d'or sont dans deux coins opposés et, en équipe, au milieu du couloir central. Très peu de petites mines d'or disputées.",
      en: "A large deer pack near each town center and two large woodlines per player. Large gold mines sit in two opposite corners and, in team games, in the middle of the central lane. Very few contested small gold mines.",
    },
    tips: [
      { fr: "Les passages se ferment avec peu de murs : une base fermée permet un Château rapide ou une 2e TC.", en: "The passes close with few walls: a walled base allows a fast Castle or a second town center." },
      { fr: "Les couloirs des bords mènent au site sacré et aux relais : une petite armée peut y passer sans être vue.", en: "The edge lanes lead to a sacred site and the trade posts: a small army can slip through unseen." },
    ],
    team: {
      fr: "Le couloir central concentre l'or : tenez-le à deux pendant qu'un joueur prend un couloir latéral.",
      en: "The central lane holds the gold: hold it as a pair while one player takes a side lane.",
    },
    source: wiki("Altai"),
  },
  {
    slug: "canal",
    name: "Canal",
    ids: [2135364],
    kind: "hybrid",
    openness: "mixed",
    walls: "medium",
    gold: { exposure: "exposed", amount: "low" },
    food: "normal",
    wood: "low",
    sacredSites: "4",
    tradePosts: "2",
    features: ["naval", "stealth"],
    favours: ["pressure"],
    hinders: ["boom"],
    layout: {
      fr: "Les équipes partent dans deux coins opposés, entourées d'eau peu profonde que les troupes traversent. Un canal profond, réservé aux navires, relie les deux bases et coupe la carte ; un seul passage au milieu. Deux plateaux au nord et au sud avec un site sacré et un relais chacun, deux autres sites sacrés près du canal.",
      en: "Teams start in two opposite corners, surrounded by shallow water troops can wade through. A deep canal, for ships only, links both bases and splits the map, with a single crossing in the middle. Two plateaus north and south with a sacred site and a trade post each, two more sacred sites near the canal.",
    },
    resources: {
      fr: "Seulement des petites mines d'or et de pierre. Les joueurs du coin ont 2 mines de chaque près du TC, ceux de l'extérieur 1 seule mais plus de moutons. Peu de cerfs et peu de bois, surtout au centre : le poisson du canal compte.",
      en: "Only small gold and stone deposits. Corner players get 2 of each near the town center, outer players only 1 but more sheep. Few deer and little wood, mostly in the center: canal fish matters.",
    },
    tips: [
      { fr: "Le canal mène droit chez l'adversaire : sans flotte, tes pêcheurs et ta base sont exposés.", en: "The canal leads straight to the enemy: without a fleet, your fishers and your base are exposed." },
      { fr: "Les ressources de départ s'épuisent vite : sors tôt prendre le centre.", en: "Starting resources run out fast: leave early to take the center." },
    ],
    team: {
      fr: "Un joueur tient l'eau pendant que les autres prennent le centre et les plateaux.",
      en: "One player holds the water while the others take the center and the plateaus.",
    },
    source: wiki("Canal"),
  },
];

const BY_ID = new Map(MAPS.flatMap((m) => m.ids.map((id) => [id, m] as const)));
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
const BY_NAME = new Map(MAPS.map((m) => [norm(m.name), m]));

/** A map sheet from its aoe4world id, its name ("Dry Arabia") or its 1DIFF slug ("dry-arabia"). */
export function mapSheet(key: number | string | null | undefined): MapSheet | null {
  if (key === null || key === undefined || key === "") return null;
  if (typeof key === "number" || /^\d+$/.test(key)) return BY_ID.get(Number(key)) ?? null;
  return BY_NAME.get(norm(key)) ?? MAPS.find((m) => m.slug === key) ?? null;
}

export const txt = (t: Txt, lang: Lang) => t[lang];

/**
 * French names of the maps (1DIFF's own translations, Martin 14/12: "les cartes ne sont pas traduites"),
 * and the type of the maps that have no sheet yet. Keys are aoe4world's spelling.
 */
const MAP_FR: Record<string, string> = {
  "Dry Arabia": "Arabie aride",
  Cliffside: "Falaises",
  Fangs: "Crocs",
  "Golden Pit": "Fosse dorée",
  Highwoods: "Hauts-Bois",
  Marshland: "Marécages",
  "King of the Hill": "Roi de la colline",
  Waterholes: "Points d'eau",
  Archipelago: "Archipel",
  "The Pit": "La Fosse",
  Flankwoods: "Bois des flancs",
  "Golden Heights": "Hauteurs dorées",
  Baltic: "Baltique",
  "Hill and Dale": "Monts et vallées",
  Sunkenlands: "Terres englouties",
  "Relic River": "Rivière des reliques",
  "Snake River": "Rivière du serpent",
  Waterlanes: "Voies d'eau",
  "Mountain Clearing": "Clairière de montagne",
  "Danube River": "Danube",
  Altai: "Altaï",
  "West Lake": "Lac de l'Ouest",
  Thickets: "Fourrés",
  "Mongolian Heights": "Hauteurs mongoles",
  "Boulder Bay": "Baie des rochers",
  "French Pass": "Col français",
  "Forest Ponds": "Étangs de la forêt",
  "Rocky River": "Rivière rocheuse",
  "Four Lakes": "Quatre lacs",
  Prairie: "Prairie",
  Migration: "Migration",
  Mediterranean: "Méditerranée",
};
const KIND_NO_SHEET: Record<string, MapKind> = { "West Lake": "hybrid", Nagari: "land", Thickets: "land", "Mongolian Heights": "land", "Boulder Bay": "hybrid", "Four Lakes": "hybrid", Mediterranean: "water", Migration: "water", "Forest Ponds": "land", "French Pass": "land", "Rocky River": "hybrid", Prairie: "land" };

/** A map name in the reader's language (aoe4world's English name otherwise). */
export const mapName = (name: string, lang: Lang) => (lang === "fr" ? (MAP_FR[name] ?? name) : name);
/** Land, hybrid or water, from the map's sheet or the short list above; land when unknown. */
export const mapKind = (name: string, id?: number): MapKind => (id !== undefined ? mapSheet(id)?.kind : undefined) ?? mapSheet(name)?.kind ?? KIND_NO_SHEET[name] ?? "land";
