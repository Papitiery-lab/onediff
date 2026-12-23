import { describe, expect, it } from "vitest";
import { onTopic } from "./channel-feed";
import { AOE4_TOPIC } from "@/games/aoe4/youtube/channels";
import { LOL_TOPIC } from "@/games/lol/youtube/channels";
import { POKEMON_TOPIC } from "@/games/pokemon/youtube/channels";
import { WOW_TOPIC } from "@/games/wow/youtube/channels";

const list = (...titles: string[]) => titles.map((title) => ({ title }));

describe("onTopic", () => {
  it("lets every channel through without a topic, and an empty feed too", () => {
    expect(onTopic(list("anything"), undefined)).toBe(true);
    expect(onTopic([], AOE4_TOPIC)).toBe(true);
  });

  it("asks for two uploads about the game, one when the channel has fewer than five", () => {
    expect(onTopic(list("AoE4 tier list", "My holidays", "Cooking", "Running", "Garden"), AOE4_TOPIC)).toBe(false);
    expect(onTopic(list("AoE4 tier list", "My holidays", "Delhi build order", "Running", "Garden"), AOE4_TOPIC)).toBe(true);
    expect(onTopic(list("My holidays", "Cooking"), AOE4_TOPIC)).toBe(false);
    expect(onTopic(list("AoE4 tier list"), AOE4_TOPIC)).toBe(true);
    expect(onTopic([{ title: "Live", description: "Age of Empires IV ranked" }, { title: "Live 2", description: "aoe4 again" }], AOE4_TOPIC)).toBe(true);
  });

  // Titles read on the site on 23/12: the channels shown by mistake, then real creators whose titles rarely name the game.
  it("leaves out the channels that were someone else's", () => {
    expect(onTopic(list("FRANCE 3 EGC-LYON", "France3 EGC Rouen", "TOP 12 2022"), AOE4_TOPIC)).toBe(false);
    expect(onTopic(list("READ DESC: Craftel's Stomach Growling ASMR Compilation", "Muma Perori’s Stomach Growling"), WOW_TOPIC)).toBe(false);
    expect(onTopic(list("How Quantum Entanglement Destroyed Happy Wheels Speedruns", "Red Ball 4 Tool-Assisted Speedrun WR Explained - Part 1"), WOW_TOPIC)).toBe(false);
    expect(onTopic(list("Болтаем о жизни"), WOW_TOPIC)).toBe(false);
    expect(onTopic(list("La véritable histoire de Jean-Marie Le Pen - HDG #73", "La Mort blanche : le sniper le plus meurtrier de l’histoire - HDG #74"), WOW_TOPIC)).toBe(false);
    expect(onTopic(list("UNRANKED to MASTER in 13 Hours- Lee Sin Gameplay Guide", "How to carry as Yasuo"), POKEMON_TOPIC)).toBe(false);
  });

  it("keeps the real creators", () => {
    expect(onTopic(list("Le Top10 Ladder qui me Troll ? (Japon vs Ayyubids)", "coRe qui veut me Wololo ! (Ottoman vs Delhi)"), AOE4_TOPIC)).toBe(true);
    expect(onTopic(list("Beasty's New Build Is Absolutely RIDICULOUS", "English Rangers VS The Viking Horde", "He Turned His Viking Base Into A Damn Bunker", "The AoE4 Devs Just Listened To Everyone"), AOE4_TOPIC)).toBe(true);
    expect(onTopic(list("Marinelord vs. VortiX - $20,000 EGC Masters Winter - S2 - Playoffs", "VortiX vs. Puppypaw - $20,000 EGC Masters Winter", "VortiX vs. Wam", "Scarlet Devil vs. Wam", "Puppypaw vs. Scarlet Devil"), AOE4_TOPIC)).toBe(true);
    expect(onTopic(list("Golden Horde Full Breakdown", "Road to Conqueror: 4 Must-Knows"), AOE4_TOPIC)).toBe(true);
    expect(onTopic(list("TESTING ARCANE BUFFS! RANKING TO 12", "REVENGE OF THE WATER BOY | HYJAL DIES TONIGHT - ARCANE MAGE POV", "MAGE BUFFS, THANK THE HEAVENS"), WOW_TOPIC)).toBe(true);
    expect(onTopic(list("Why Is Blizzard Doing This? PVP Needs HELP", "Solo Shuffle to 2400"), WOW_TOPIC)).toBe(true);
    expect(onTopic(list("This is my FAVORITE team right now", "Mega Latias just won a tournament!", "Regirock is BACK", "The NEW Pokemon Champions format is HERE"), POKEMON_TOPIC)).toBe(true);
    expect(onTopic(list("DISTORSION + MUR DÉFENSIFS", "Ma team AMPHINOBI SYNERGIE 🥷 Pokémon Champions", "Match de WORLD CUP pour LOUIS 🇫🇷 Pokémon Champions"), POKEMON_TOPIC)).toBe(true);
    expect(onTopic(list("UNRANKED to MASTER in 13 Hours- Lee Sin Gameplay Guide", "The jungle pathing nobody uses"), LOL_TOPIC)).toBe(true);
  });
});
