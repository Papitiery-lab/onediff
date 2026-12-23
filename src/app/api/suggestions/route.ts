import { limitByIp } from "@/core/account/rate-limit";
import { searchPlayers } from "@/games/aoe4/aoe4world/client";
import { forgivingPlayerSearch } from "@/games/aoe4/aoe4world/forgiving-search";
import type { Lang } from "@/i18n/format";
import { civLabel } from "@/games/aoe4/aoe4world/labels";
import { CIV_GUIDE, civGuide } from "@/games/aoe4/data/civ-guide";
import { getCatalog, getTechnologies, type CatalogItem } from "@/games/aoe4/data/encyclopedia";
import { getChampions, getItems } from "@/games/lol/data/ddragon";
import { getDb } from "@/core/db";
import { searchKnown } from "@/games/lol/players/store";
import { parseRiotId as parseLolId, PLATFORMS as LOL_PLATFORMS, riotIdSlug } from "@/games/lol/riot/regions";
import { foldText, fuzzyRank, matchesAsTyped } from "@/lib/fuzzy";
import { rankMixed } from "@/lib/mixed-rank";
import { HEROES, fold, heroPortrait } from "@/games/hots/model";
import { FACTIONS } from "@/games/dow4/data";
import { ALL_ENTRIES, entryHref } from "@/games/dow4/codex";
import { getTft } from "@/games/tft/data/ddragon";
import { searchPlayers as searchSc2Players } from "@/games/sc2/pulse/client";
import { searchCharacters } from "@/games/wow/raiderio";
import { characterPath, parseCharacter, realmSlug } from "@/games/wow/model";
import { ITEMS, itemName, MOVES, moveName, SPECIES, speciesName, typeName } from "@/games/pokemon/dex";

/** One suggestion under a search field. */
/** `value` is what a form receives when the pick fills the field (a profile id for players). */
export type Suggestion = { label: string; href: string; detail?: string; icon?: string; group?: string; value?: string; game?: string };

export const SOURCES = ["aoe4", "encyclopedie", "unites", "batiments", "technologies", "joueurs-aoe4", "champions", "objets", "joueurs-sc2", "joueurs-lol", "lol", "joueurs-tft", "pokemon", "tft", "hots", "dow4", "wow", "tout"] as const;
export type Source = (typeof SOURCES)[number];
const isSource = (s: string | null): s is Source => SOURCES.includes(s as Source);

const ENC = "/aoe4/encyclopedie";

async function catalog(kind: "unites" | "batiments" | "technologies", q: string, limit: number, lang: Lang): Promise<Suggestion[]> {
  const items: CatalogItem[] = kind === "technologies" ? (await getTechnologies()).items : await getCatalog(kind);
  const group = { unites: "Unité", batiments: "Bâtiment", technologies: "Technologie" }[kind];
  // Variants of one unit share its name (e.g. a civ's own version): suggest the name once.
  const seen = new Set<string>();
  const unique = items.filter((i) => !seen.has(i.fr) && seen.add(i.fr));
  return fuzzyRank(q, unique, (i) => [i.fr, i.en], (i) => i.fr, limit).map((i) => ({
    label: lang === "en" ? i.en : i.fr,
    href: `${ENC}/${kind}/${i.id}`,
    detail: i.fr !== i.en ? (lang === "en" ? i.fr : i.en) : undefined,
    icon: i.icon,
    group,
  }));
}

function civs(q: string, limit: number, lang: Lang): Suggestion[] {
  const list = Object.keys(CIV_GUIDE).map((slug) => ({ slug, label: civLabel(slug, lang), keywords: civGuide(slug, lang).keywords }));
  // Typos are forgiven on the civ's name only: on its keywords they put a civ above the real answer ("lancier" is not "bannières").
  const names = (c: (typeof list)[number]) => [c.label, c.slug.replace(/_/g, " "), ...c.keywords.filter((k) => matchesAsTyped(q, [k]))];
  return fuzzyRank(q, list, names, (c) => c.label, limit).map((c) => ({
    label: c.label,
    href: `${ENC}/civilisations/${c.slug}`,
    group: "Civilisation",
  }));
}

/** The game a page belongs to, from its address (for the game tile of the home search). */
function gameOf(href: string): string {
  const seg = href.split("/")[1];
  return seg === "pokemon-champions" ? "pokemon-champions" : seg;
}

/**
 * The home search: one field for every game. Players (AoE IV, SC2, WoW) and the games' own lists
 * (encyclopedia, champions, heroes, Pokémon...) answered together; each game gets its turn in the list.
 * Local lists are free; the three player searches are short remote calls (waiting, not computing).
 */
async function suggestAll(q: string, lang: Lang, currentGame?: string): Promise<Suggestion[]> {
  const safe = (p: Promise<Suggestion[]>) => p.catch(() => [] as Suggestion[]);
  const players = q.length >= 3;
  const lists = await Promise.all([
    safe(suggest("encyclopedie", q, lang)),
    safe(suggest("champions", q, lang)),
    players ? safe(lolPlayers(q)) : Promise.resolve([]),
    safe(suggest("pokemon", q, lang)),
    players ? safe(suggest("joueurs-aoe4", q, lang)) : Promise.resolve([]),
    players ? safe(suggest("wow", q, lang)) : Promise.resolve([]),
  ]);
  const players_ = new Set([2, 4, 5]);
  const tagged = lists.map((list, i) =>
    list.slice(0, players_.has(i) ? 3 : 3).map((h) => ({ ...h, game: gameOf(h.href), group: players_.has(i) ? "Joueur" : h.group })),
  );
  // Best match first (exact, start of name, start of word), then the page's game, then the games in turn so a common name does not fill the list with one game.
  return rankMixed(q, tagged, currentGame);
}

/**
 * Riot has no search by name: a full "Name#TAG" opens the profile (EUW unless a server is picked on the page), and the
 * players that 1DIFF players looked up before are suggested while typing, each with its tag.
 */
async function lolPlayers(q: string, game: "lol" | "tft" = "lol"): Promise<Suggestion[]> {
  const out: Suggestion[] = [];
  const typed = q.includes("#") ? parseLolId(q) : null;
  if (typed) out.push({ label: `${typed.gameName}#${typed.tagLine}`, href: `/${game}/joueurs/euw1/${riotIdSlug(typed.gameName, typed.tagLine)}`, detail: "EUW", group: "Joueur" });
  const db = await getDb().catch(() => null);
  if (db) {
    const known = await searchKnown(db, q).catch(() => []);
    for (const k of known) {
      const href = `/${game}/joueurs/${k.platform}/${riotIdSlug(k.gameName, k.tagLine)}`;
      if (!out.some((o) => o.href === href)) out.push({ label: `${k.gameName}#${k.tagLine}`, href, detail: LOL_PLATFORMS[k.platform].label, group: "Joueur" });
    }
  }
  return out;
}

async function suggest(source: Source, q: string, lang: Lang, currentGame?: string): Promise<Suggestion[]> {
  switch (source) {
    case "joueurs-lol":
      return lolPlayers(q);
    case "joueurs-tft":
      return lolPlayers(q, "tft");
    case "lol": {
      const [players, champs, items] = await Promise.all([lolPlayers(q), suggest("champions", q, lang), suggest("objets", q, lang)]);
      return [...players.slice(0, 6), ...champs.slice(0, 5), ...items.slice(0, 3)];
    }
    case "tout":
      return suggestAll(q, lang, currentGame);
    case "aoe4": {
      // The header search: players first (a name of 3 letters or more), then the encyclopedia.
      const [players, wiki] = await Promise.all([
        q.length >= 3 ? suggest("joueurs-aoe4", q, lang).catch(() => []) : Promise.resolve([]),
        suggest("encyclopedie", q, lang),
      ]);
      const who = players.slice(0, 4).map((p) => ({ ...p, group: "Joueur" }));
      // "chevalier" is a unit before it is a pseudo: the encyclopedia leads when its best hit starts with the query.
      const wikiFirst = wiki.length > 0 && foldText(wiki[0].label).startsWith(foldText(q));
      return (wikiFirst ? [...wiki.slice(0, 6), ...who, ...wiki.slice(6)] : [...who, ...wiki]).slice(0, 12);
    }
    case "encyclopedie": {
      const [c, u, b, t] = await Promise.all([civs(q, 3, lang), catalog("unites", q, 4, lang), catalog("batiments", q, 3, lang), catalog("technologies", q, 3, lang)]);
      return [...c, ...u, ...b, ...t].slice(0, 10);
    }
    case "unites":
    case "batiments":
    case "technologies":
      return catalog(source, q, 8, lang);
    case "joueurs-aoe4": {
      const players = await forgivingPlayerSearch(q, searchPlayers);
      const lower = q.toLowerCase();
      const rank = (name: string) => (name.toLowerCase() === lower ? 0 : name.toLowerCase().startsWith(lower) ? 1 : 2);
      return [...players]
        .sort((a, b) => rank(a.name) - rank(b.name) || (b.last_game_at ?? "").localeCompare(a.last_game_at ?? ""))
        .slice(0, 8)
        .map((p) => ({ label: p.name, href: `/aoe4/joueurs/${p.profile_id}`, detail: p.country?.toUpperCase(), value: String(p.profile_id) }));
    }
    case "joueurs-sc2":
      return ((await searchSc2Players(q)) ?? []).slice(0, 8).map((p) => ({
        label: p.pro ? `${p.pro.nickname} (${p.name})` : p.name,
        href: `/sc2/joueurs/${p.id}`,
        detail: [p.region, p.rating ?? p.ratingMax].filter(Boolean).join(" · "),
        value: String(p.id),
      }));
    case "pokemon": {
      // Pokémon Champions: Pokémon first, then attacks and items (names in both languages).
      const mons = fuzzyRank(q, SPECIES, (s) => [s.name, s.fr], (s) => s.name, 6).map((s) => ({ label: speciesName(s, lang), href: `/pokemon-champions/pokemon/${s.id}`, detail: s.fr !== s.name ? (lang === "en" ? s.fr : s.name) : undefined, group: "Pokémon" }));
      const moves = fuzzyRank(q, Object.entries(MOVES), ([, m]) => [m.name, m.fr], ([, m]) => m.name, 3).map(([id, m]) => ({ label: moveName(id, lang), href: `/pokemon-champions/attaques?q=${encodeURIComponent(m.name)}`, detail: typeName(m.type, lang), group: "Attaque", value: id }));
      const items = fuzzyRank(q, Object.entries(ITEMS), ([, i]) => [i.name, i.fr], ([, i]) => i.name, 3).map(([id, i]) => ({ label: itemName(id, lang), href: `/pokemon-champions/objets?q=${encodeURIComponent(i.name)}`, group: "Objet", value: id }));
      return [...mons, ...moves, ...items];
    }
    case "dow4": {
      // Units, commanders and buildings of the four factions, found by name or by any other name the sources use.
      const kind = lang === "en" ? ({ unit: "Unit", commander: "Commander", building: "Building" } as const) : ({ unit: "Unité", commander: "Commandant", building: "Bâtiment" } as const);
      const all = ALL_ENTRIES.map((e) => ({ e, faction: FACTIONS.find((f) => f.id === e.faction)! }));
      return fuzzyRank(q, all, ({ e }) => [e.name, foldText(e.name), ...(e.aka ?? [])], ({ e }) => e.name).map(({ e, faction }) => ({ label: e.name, href: entryHref(e), detail: `${faction.name} · ${kind[e.kind]}`, group: "Dawn of War IV" }));
    }
    case "hots":
      return fuzzyRank(q, HEROES, (h) => [h.name, fold(h.name)], (h) => h.name).map((h) => ({ label: h.name, href: `/hots/heros/${h.slug}`, icon: heroPortrait(h.slug), group: "Héros" }));
    case "wow": {
      // A pasted address or "name realm" goes straight to its sheet; a name lists the characters Raider.io knows (any alphabet, accents too).
      const direct = parseCharacter(q);
      const first = direct ? direct.name : q.split(/[\s-]+/)[0];
      const realmPart = direct ? direct.realm : realmSlug(q.split(/[\s-]+/).slice(1).join(" "));
      const found = (await searchCharacters(first)) ?? [];
      const wanted = realmPart ? found.filter((h) => h.realmSlug.startsWith(realmPart) || realmSlug(h.realm).startsWith(realmPart)) : found;
      const mine = (wanted.length > 0 ? wanted : found).slice(0, 8).map((h) => ({
        label: h.name,
        href: characterPath({ region: h.region as "eu", realm: h.realmSlug, name: h.name }),
        detail: [h.realm, h.region.toUpperCase(), h.cls].filter(Boolean).join(" · "),
        icon: h.thumbnail ?? undefined,
      }));
      if (direct && !mine.some((m) => m.href === characterPath(direct))) {
        mine.unshift({ label: direct.name, href: characterPath(direct), detail: `${direct.realm} · ${direct.region.toUpperCase()}`, icon: undefined });
      }
      return mine;
    }
    case "tft": {
      const [d, players] = await Promise.all([getTft(), lolPlayers(q, "tft")]);
      if (!d) return players;
      const all = [
        ...d.champions.map((x) => ({ ...x, href: `/tft/champions/${x.id}`, group: "Champion", direct: true })),
        ...d.traits.map((x) => ({ ...x, href: "/tft/traits", group: "Trait", direct: false })),
        ...d.items.map((x) => ({ ...x, href: `/tft/objets/${x.id}`, group: "Objet", direct: true })),
        ...d.augments.map((x) => ({ ...x, href: "/tft/augments", group: "Augment", direct: false })),
      ];
      const found = fuzzyRank(q, all, (x) => [x.name], (x) => x.name).map((x) => ({ label: x.name, href: x.direct ? x.href : `${x.href}?q=${encodeURIComponent(x.name)}`, icon: x.icon, group: x.group }));
      return [...players.slice(0, 5), ...found];
    }
    case "champions":
      return fuzzyRank(q, await getChampions(), (c) => [c.name, c.id, c.title], (c) => c.name).map((c) => ({
        label: c.name,
        href: `/lol/champions/${c.id}`,
        detail: c.title,
        icon: c.icon,
      }));
    case "objets":
      return fuzzyRank(q, await getItems(), (i) => [i.name], (i) => i.name).map((i) => ({
        label: i.name,
        href: `/lol/objets/${i.id}`,
        detail: `${i.price} PO`,
        icon: i.icon,
      }));
  }
}

const GROUP_EN: Record<string, string> = {
  Unité: "Unit", Bâtiment: "Building", Technologie: "Technology", Civilisation: "Civilization", Joueur: "Player",
  Attaque: "Move", Objet: "Item", Champion: "Champion", Trait: "Trait", Augment: "Augment",
};

/** Suggestions for a search field, forgiving typos: `?source=encyclopedie&q=chevlier`. */
export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const source = sp.get("source");
  const q = sp.get("q")?.trim() ?? "";
  // Players come from aoe4world, which needs 3 letters; the local lists answer from 2.
  if (!isSource(source) || q.length < (source === "joueurs-aoe4" || source === "joueurs-sc2" ? 3 : 2)) return Response.json({ hits: [] });
  const limited = await limitByIp(req, "api:suggestions", 120, 1, { hits: [] });
  if (limited) return limited;
  try {
    const lang: Lang = sp.get("lang") === "en" ? "en" : "fr";
    // The page the search is typed on gives its game the edge at equal rank (referer: path only is used).
    let page = "";
    try {
      page = new URL(req.headers.get("referer") ?? "", "http://x").pathname.replace(/^\/en(?=\/)/, "");
    } catch {}
    const here = page.startsWith("/wow/forever") ? "wow" : page.split("/")[1] || undefined;
    const hits = await suggest(source, q, lang, here);
    // Group names are written in French in the code: translate them for the English site.
    return Response.json({ hits: lang === "en" ? hits.map((h) => ({ ...h, group: h.group && GROUP_EN[h.group] ? GROUP_EN[h.group] : h.group })) : hits });
  } catch (e) {
    console.error(e);
    return Response.json({ hits: [] });
  }
}
