"use client";

import { useLocale } from "next-intl";
import { usePathname } from "@/i18n/navigation";
import { Link } from "@/i18n/navigation";
import { GAME_NAME } from "@/components/common/game-names";
import { hasPage } from "@/components/common/has-page";

const SITE = "https://onediff.app";

/** Words that read badly from the address (acronyms, "moi"), by language: [fr, en]. The rest is the address itself, capitalised. */
const WORDS: Record<string, [string, string]> = {
  moi: ["Mon profil", "My profile"],
  pvp: ["PvP", "PvP"],
  pve: ["PvE", "PvE"],
  forever: ["Forever", "Forever"],
  niveau: ["Montée en niveau", "Leveling"],
  conseils: ["Conseils", "Advice"],
  "hotel-des-ventes": ["Hôtel des ventes", "Auction house"],
  "or-metiers": ["Or et métiers", "Gold and professions"],
  donjons: ["Donjons", "Dungeons"],
  personnage: ["Personnage", "Character"],
  guilde: ["Guilde", "Guild"],
  outils: ["Outils", "Tools"],
  meta: ["Méta", "Meta"],
  "mythique-plus": ["Mythique+", "Mythic+"],
  esport: ["E-sport", "Esports"],
  butin: ["Butin", "Loot"],
  equipement: ["Équipement", "Gear"],
  objet: ["Objet", "Item"],
  videos: ["Vidéos", "Videos"],
  patchs: ["Patchs", "Patches"],
  classe: ["Classe", "Class"],
  "tier-list": ["Tier list", "Tier list"],
  boss: ["Boss de raid", "Raid bosses"],
  specs: ["Top par spé", "Top by spec"],
};

/** Pokémon Champions pages whose address is French: named as the menu names them (the same word means something else elsewhere). */
const POKEMON_WORDS: Record<string, [string, string]> = {
  joueur: ["Mon profil", "My profile"],
  combat: ["Combattre", "Battle"],
  constructeur: ["Constructeur", "Team builder"],
  simulateur: ["Calculateur de dégâts", "Damage calculator"],
  vitesses: ["Vitesses", "Speeds"],
  equipes: ["Équipes de référence", "Reference teams"],
  attaques: ["Attaques", "Moves"],
  objets: ["Objets", "Items"],
  videos: ["Vidéos", "Videos"],
  styles: ["Guides par style", "Style guides"],
  "tier-list": ["Tier list", "Tier list"],
  duel: ["Duel", "Duel"],
  esport: ["Tournois", "Tournaments"],
  pokemon: ["Pokémon", "Pokémon"],
};

/** Dofus pages, named as its menu names them. */
const DOFUS_WORDS: Record<string, [string, string]> = {
  "la-forge": ["La Forge", "The Forge"],
  encyclopedie: ["Encyclopédie", "Encyclopedia"],
  builds: ["Mes builds", "My builds"],
  poutch: ["Poutch et Kolizéum", "Poutch and Kolizeum"],
  esport: ["Compétition", "Competition"],
  "quelle-classe": ["Quelle classe jouer ?", "Which class should I play?"],
  "builds-videos": ["Builds vus en vidéo", "Builds seen in videos"],
  galerie: ["Galerie de builds", "Build gallery"],
  atelier: ["Atelier de craft", "Craft workshop"],
  comparer: ["Comparer deux builds", "Compare two builds"],
  suivi: ["Suivi Kolizéum", "Kolizeum tracker"],
};
const BY_GAME: Record<string, Record<string, [string, string]>> = { "pokemon-champions": POKEMON_WORDS, dofus: DOFUS_WORDS };

/** "mythique-plus" → "Mythique plus": pages carry no title table, the address is the label. */
const label = (seg: string, prev?: string, lang = "fr", game = "") => {
  // A raw id never shows: the player's profile and a game are named by what they are (audit 22/12).
  if (/^\d+$/.test(seg) && prev === "butin") return lang === "en" ? "Dungeon or raid" : "Donjon ou raid";
  if (/^\d+$/.test(seg) && prev === "objet") return lang === "en" ? "Item" : "Objet";
  if (/^\d+$/.test(seg)) return prev === "parties" ? (lang === "en" ? "Game" : "Partie") : lang === "en" ? "Profile" : "Profil";
  // Server codes read as codes: "euw1" → "EUW", "eu" → "EU" (audit 23/12).
  if (/^(eu|us|kr|tw|cn|na|ru|jp)$/.test(seg)) return seg.toUpperCase();
  if (/^(euw|eun|na|br|la|oc|tr|jp|me|sg|tw|vn|ph|th|kr)\d$/.test(seg)) return seg.slice(0, -1).toUpperCase();
  // Named as the menu names it: "Top par spé" under Mythic+, not the address word (menu review 26/12).
  if (seg === "builds" && prev === "mythique-plus") return lang === "en" ? "Top by spec" : "Top par spé";
  const word = BY_GAME[game]?.[seg] ?? WORDS[seg];
  if (word) return word[lang === "en" ? 1 : 0];
  // A number put before the words of an address ("263-dofus-cup") is not part of the name.
  const s = decodeURIComponent(seg).replace(/^\d+-(?=[a-z])/, "").replace(/-/g, " ");
  return s.charAt(0).toUpperCase() + s.slice(1);
};

/**
 * Trail under the header on pages two levels deep or more (audit 14/12): Home > game > section…, with BreadcrumbList data
 * for search engines. Player, match and other id pages show only the levels up to their section.
 */
export function Breadcrumbs() {
  const path = usePathname();
  const lang = useLocale();
  const segs = path.split("/").filter(Boolean);
  if (segs.length < 2) return null;
  const home = lang === "en" ? "Home" : "Accueil";
  const prefix = lang === "en" ? "/en" : "";
  const items = [{ name: home, href: "/" }];
  segs.forEach((s, i) => items.push({ name: i === 0 ? (GAME_NAME[s] ?? label(s)) : label(s, segs[i - 1], lang, segs[0]), href: `/${segs.slice(0, i + 1).join("/")}` }));
  const data = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.filter((it, i) => i === items.length - 1 || hasPage(it.href)).map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.name, item: `${SITE}${prefix}${it.href === "/" ? "" : it.href}` })),
  };
  return (
    <nav aria-label={lang === "en" ? "Breadcrumb" : "Fil d'Ariane"} className="mb-4 text-xs text-muted-foreground">
      <ol className="flex items-center gap-x-1.5 gap-y-1 overflow-x-auto whitespace-nowrap [scrollbar-width:none] max-sm:-my-3 max-sm:flex-nowrap max-sm:py-3 sm:flex-wrap sm:overflow-visible">
        {items.map((it, i) => (
          <li key={it.href} className="flex shrink-0 items-center gap-1.5">
            {i === items.length - 1 ? (
              <span aria-current="page" className="truncate font-medium text-foreground/80">{it.name}</span>
            ) : !hasPage(it.href) ? (
              <span>{it.name}</span>
            ) : (
              <Link href={it.href} className="crumb hover:text-foreground hover:underline">{it.name}</Link>
            )}
            {/* The separator ends the item before it, so a wrapped line never starts with "›". */}
            {i < items.length - 1 && <span aria-hidden>›</span>}
          </li>
        ))}
      </ol>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />
    </nav>
  );
}
