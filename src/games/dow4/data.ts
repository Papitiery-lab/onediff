import type { Lang } from "@/i18n/format";

/**
 * Dawn of War IV, the competitive knowledge of 1DIFF: units, tier lists and builds per faction.
 * Source: the community (tier lists and guides of the creators named on each entry) and the beta; numbers are
 * dated and can change with every patch. Written in French and English. No price, no config, no press score.
 */
import type { Bilingual, FactionId, Tier } from "./codex/types";
export type { Bilingual, FactionId, Tier };

const L = (fr: string, en: string): Bilingual => ({ fr, en });

export type TierList = { source: string; note: Bilingual; rows: Record<Tier, string[]> };
export type Build = { name: Bilingual; source: Bilingual | string; tag: Bilingual; steps: Bilingual[] };

export const FACTIONS: { id: FactionId; name: string; color: string; glow: string; summary: Bilingual; tags: [Bilingual, Bilingual] }[] = [
  { id: "sm", name: "Space Marines", color: "#3d72f0", glow: "rgb(61 114 240 / 0.45)", summary: L("Peu d’unités, chères et solides. Le tempo et les Outriders font la différence.", "Few, costly, sturdy units. Tempo and Outriders make the difference."), tags: [L("Chaplain, Cyrus", "Chaplain, Cyrus"), L("Réserve et Thunderhawk", "Reserve and Thunderhawk")] },
  { id: "ork", name: "Orks", color: "#69b52e", glow: "rgb(105 181 46 / 0.45)", summary: L("Le nombre et le Waaagh. Des bannières partout, un timing d’attaque.", "Numbers and Waaagh. Banners everywhere, a timing attack."), tags: [L("Squig Hogs, Gun Wagon", "Squig Hogs, Gun Wagon"), L("Bâtiments qui tirent", "Buildings that shoot")] },
  { id: "nec", name: "Necrons", color: "#2fe0a6", glow: "rgb(47 224 166 / 0.4)", summary: L("Lents au début, imparables ensuite. Résurrection et téléportation.", "Slow early, unstoppable later. Resurrection and teleportation."), tags: [L("Scarabs, Wraiths", "Scarabs, Wraiths"), L("Matrice de Dominion", "Dominion matrix")] },
  { id: "adm", name: "Adeptus Mechanicus", color: "#e2552f", glow: "rgb(226 85 47 / 0.42)", summary: L("Un réseau de bâtiments connectés, du tir longue portée et des Rust Stalkers.", "A network of linked buildings, long-range fire and Rust Stalkers."), tags: [L("Kastelan, Scorpius", "Kastelan, Scorpius"), L("Noosphère", "Noosphere")] },
];

export const factionOf = (id: string | undefined) => FACTIONS.find((f) => f.id === id) ?? FACTIONS[3];
export const tx = (v: Bilingual | string, lang: Lang) => (typeof v === "string" ? v : v[lang === "en" ? "en" : "fr"]);

export const TIERS: Record<FactionId, TierList> = {
sm: { source: 'Tao', note: L('Après le patch 1.0.5, une semaine après la sortie', 'After patch 1.0.5, one week after release'), rows: { S: ['Chaplain', 'Intercessors', 'Bladeguard Veterans', 'Outriders', 'Repulsor Executioner'], A: ['Captain Cyrus', 'Infiltrators', 'Gladiator Reaper'], B: ['Company Master', 'Assault Intercessors', 'Invictor'], C: ['Chief Librarian', 'Redemptor', 'Terminators'], D: ['Eradicators', 'Eliminators'] } },
ork: { source: 'Blue Inferno', note: L('Dernière bêta fermée : flexibilité, dégâts, coût', 'Last closed beta: flexibility, damage, cost'), rows: { S: ['Squig Hog Riders', 'Beast Snagga Boyz', 'Wurrboy', 'Gun Wagon'], A: ['Shooters', 'Sluggers', 'Flash Gitz', 'Gorkanaut'], B: ['Storm Boyz', 'Deff Koptas', 'Gretchin', 'Mega Nobz'], C: ['Bomb Squigs', 'Mek Boy'], D: ['Deff Dread', 'Mek Gun'] } },
nec: { source: 'Blue Inferno', note: L('Dernière bêta fermée : flexibilité, dégâts, coût', 'Last closed beta: flexibility, damage, cost'), rows: { S: ['Canoptek Spider', 'Canoptek Wraith'], A: ['Immortals', 'Scarabs', 'Warriors', 'Deathmarks'], B: ['Lychguard', 'Scorpekh Destroyers', 'Doomstalker', 'Monolith'], C: ['Triarch Stalker', 'Void Dragon'], D: ['Protocol Relay T2'] } },
adm: { source: 'Blue Inferno', note: L('Dernière bêta fermée : flexibilité, dégâts, coût', 'Last closed beta: flexibility, damage, cost'), rows: { S: ['Kastelan Robots', 'Scorpius Disintegrator', 'Emanatus Field Generator'], A: ['Electro-Priests', 'Vanguard', 'Datasmith', 'Rust Stalkers', 'Void Shield Generator'], B: ['Rangers', 'Ironstrider', 'Onager', 'Knight Castellan'], C: ['Kataphron Breachers', 'Cognis Platform'], D: [] } }
};

export const BUILDS: Record<FactionId, Build[]> = {
sm: [{ name: L('Outriders et Chaplain', 'Outriders and Chaplain'), source: 'Bidal, Dawn of War Central', tag: L('Mobilité', 'Mobility'), steps: [L('Énergie d’abord : plusieurs nœuds améliorés', 'Power first: several upgraded nodes'), L('Armory, puis deux squads d’Outriders', 'Armory, then two Outrider squads'), L('Chaplain attaché aux Outriders pour harceler les flancs', 'Chaplain attached to Outriders to harass flanks'), L('Hammerfall Bunkers pour tenir, pas trop proches l’un de l’autre', 'Hammerfall Bunkers to hold, not too close together')] }],
ork: [{ name: L('Pig build', 'Pig build'), source: L('Auteur non nommé', 'Unnamed author'), tag: L('Timing', 'Timing'), steps: [L('Un seul squad de Sluggers, deux nœuds d’énergie vite', 'One Slugger squad, two power nodes fast'), L('Squig Hog Pen près d’un point, trois squads avant le commandant', 'Squig Hog Pen near a point, three squads before the commander'), L('Bannières, Bomb Squigs, deux Gun Wagons', 'Banners, Bomb Squigs, two Gun Wagons'), L('Waaagh au maximum puis Gorkanauts', 'Waaagh at max then Gorkanauts')] }],
nec: [{ name: L('Tomb Pylon et Translocation', 'Tomb Pylon and Translocation'), source: 'Haya', tag: L('All-in', 'All-in'), steps: [L('Scarab + Warrior, Convergences, recherche +25 % des Warriors', 'Scarab + Warrior, Convergences, +25 % Warrior research'), L('Tier 2 puis Protocol Relays, 5 à 7 squads de Warriors', 'Tier 2 then Protocol Relays, 5 to 7 Warrior squads'), L('Le Spider pose un Tomb Pylon près de la base ennemie', 'The Spider drops a Tomb Pylon near the enemy base'), L('4-5 Immortals en réserve puis translocation et all-in', '4-5 Immortals in reserve then translocate and all-in')] }],
adm: [{ name: L('Deux Altars et Vanguards', 'Two Altars and Vanguards'), source: L('Chaîne Dawn of War Central', 'Dawn of War Central'), tag: L('Contre tous', 'Versus all'), steps: [L('2 Vanguards + Datasmith au départ : un vers un Power Node, l’autre vers un point de Requisition', '2 Vanguards + Datasmith at start: one to a Power Node, the other to a Requisition point'), L('Le Datasmith construit 2 War Cohort Altars (85 R chacun)', 'The Datasmith builds 2 War Cohort Altars (85 R each)'), L('3 Vanguards de plus dès le premier Altar, 5 en tout', '3 more Vanguards as soon as the first Altar is done, 5 total'), L('Rust Stalkers au réseau 2, puis Sensoriums et Omnissian Cult avant 5 min', 'Rust Stalkers at network 2, then Sensoriums and Omnissian Cult before 5 min')] },
{ name: L('Castellans et Datasmith', 'Castellans and Datasmith'), source: L('Pro SC2', 'SC2 pro'), tag: L('Fin de partie', 'Late game'), steps: [L('Rust Stalkers au début, réseau niveau 5 vite', 'Rust Stalkers early, network level 5 fast'), L('Datasmiths gratuits attachés aux Castellan Robots', 'Free Datasmiths attached to Castellan Robots'), L('Maniple Expansion : un modèle de plus par squad', 'Maniple Expansion: one more model per squad'), L('Mode siège avant l’engagement, ne plus bouger', 'Siege mode before the fight, do not move')] }]
};
