/**
 * WoW Forever guide videos picked by hand (list of 23/12/2026, published 1 Nov to 22 Dec 2026, all about Forever).
 * `raid` marks boss and raid-guide videos (shown on the boss guide too).
 */
export type ForeverVideoTopic = "leveling" | "pve" | "economy" | "pvp";
export type ForeverVideo = { id: string; title: string; date: string; views: number; channel: string; lang: "fr" | "en" | "de"; topic: ForeverVideoTopic; raid?: true };

export const FOREVER_VIDEO_LIST: ForeverVideo[] = [
  { id: "DaiJ0QMowGo", date: "2026-11-10", views: 318340, channel: "We Ding Again", lang: "en", topic: "leveling", title: "Why You're Leveling Your Paladin Wrong in WoW Forever" },
  { id: "HWk8evpu0o4", date: "2026-11-14", views: 269550, channel: "Mobalytics", lang: "en", topic: "leveling", title: "WoW Forever Protection PALADIN Leveling Guide - Talents, Rotations, Professions & More!" },
  { id: "7eNwhYsqYa8", date: "2026-12-05", views: 230951, channel: "Treymanblok", lang: "en", topic: "leveling", title: "AOE Mage 1-60 Leveling Just got BETTER! - Wow Forever Guide" },
  { id: "1PM98Dn-O54", date: "2026-12-04", views: 229635, channel: "Nizar GG", lang: "en", topic: "leveling", title: "Don't Level Another Alt in WoW Forever Until You DO THIS!" },
  { id: "-nogxfmwU-I", date: "2026-11-11", views: 184454, channel: "Zygor Guides", lang: "en", topic: "leveling", title: "Things I Wish I knew BEFORE reaching Level 40 in WoW Forever" },
  { id: "3fZ0DpabEgU", date: "2026-12-19", views: 141369, channel: "RageGamingVideos", lang: "en", topic: "leveling", title: "WoW Forever - Leveling Just Got HUGE Buffs - 10 Best Actually INSANE XP Tricks Tested Guide!" },
  { id: "88d4Etzi9t4", date: "2026-11-06", views: 141202, channel: "DoubleZug", lang: "en", topic: "leveling", title: "How To Heal Leveling Dungeons in WoW Forever - Downranking is OP" },
  { id: "LztHuJ_3wcY", date: "2026-12-14", views: 122526, channel: "Nizar GG", lang: "en", topic: "leveling", title: "I Found the BEST Way to Level Shaman 1-60 FAST in WoW Forever" },
  { id: "RWPIg8imNLc", date: "2026-11-24", views: 104686, channel: "Mobalytics", lang: "en", topic: "leveling", title: "HORDE Leveling Guide (1-60) - Best Zones, Dungeons & Tips - WoW Forever" },
  { id: "PzmoejsKMog", date: "2026-11-04", views: 102959, channel: "GuideMMO", lang: "en", topic: "leveling", title: "WoW Forever Leveling Guide 1-60 ( Zones, Dungeons, Tricks & More)" },
  { id: "NIek6aa8ECA", date: "2026-11-25", views: 94684, channel: "Raxxanterax", lang: "en", topic: "leveling", title: "WoW: Forever Leveling Tips and Tricks" },
  { id: "0w9XyTQs-Ao", date: "2026-11-13", views: 92842, channel: "RampageWoW", lang: "en", topic: "leveling", title: "WoW Forever Level 40-60 Guide: Where to Level (Alliance & Horde) - No-Nonsense Guide" },
  { id: "2cSCBD2_GZw", date: "2026-11-10", views: 77963, channel: "Zalidan", lang: "fr", topic: "leveling", title: "WoW Forever : 11 erreurs qui vous font perdre des heures de leveling" },
  { id: "K1dLYGJfU3E", date: "2026-11-02", views: 63313, channel: "Mobalytics", lang: "en", topic: "leveling", title: "14 Helpful Leveling Tips to Make Your Life EASIER in WoW Forever" },
  { id: "1rTuhsmvz4I", date: "2026-11-16", views: 21312, channel: "Le Gobelin Malin", lang: "fr", topic: "leveling", title: "WoW Forever : du niveau 20 à 40, la route la plus rapide (Horde et Alliance)" },
  { id: "0hrL93rPBsU", date: "2026-11-18", views: 18484, channel: "Zalidan", lang: "fr", topic: "leveling", title: "Guide leveling voleur WoW Forever 1-60 (les talents à jour)" },
  { id: "LC7P9SRLeUU", date: "2026-11-24", views: 2608, channel: "Le Gobelin Malin", lang: "fr", topic: "leveling", title: "WoW Forever : le guide du niveau 50 à 60 (la route complète, Horde et Alliance)" },
  { id: "0Bj5IDCtjh4", date: "2026-12-10", views: 301698, channel: "Azeroth Moments", lang: "en", topic: "pve", raid: true, title: "Onyxia Has 6 Million Health and the First Raid Night Was Wipe After Wipe - WoW Forever Moments" },
  { id: "KsFDkrRe9IA", date: "2026-11-30", views: 257994, channel: "Vatts", lang: "en", topic: "pve", title: "I Tried Healing in WoW Forever. Now I Get the Shortage." },
  { id: "1kJMXdFLhA4", date: "2026-12-04", views: 231128, channel: "CaptainCoach", lang: "en", topic: "pve", title: "My Warrior Has 11 Ways to Heal Himself in WoW Forever" },
  { id: "FC7yk_j_6Po", date: "2026-11-27", views: 128180, channel: "MMARKERS", lang: "en", topic: "pve", title: "Resto/Balance Hybrid Druid Guide - WoW Forever" },
  { id: "4VsFoncPLxg", date: "2026-12-01", views: 89364, channel: "Deadmanfred", lang: "en", topic: "pve", title: "Stop Going OOM: The WoW Forever Prot Paladin Downranking Guide" },
  { id: "IFrMR8cxDqk", date: "2026-11-26", views: 72496, channel: "ZugWW", lang: "en", topic: "pve", raid: true, title: "How to Tank Scholomance - Wow Forever Guide" },
  { id: "NTuLc0_rhyA", date: "2026-12-01", views: 63901, channel: "Hozitojones", lang: "en", topic: "pve", title: "How to beat EVERY class as Shadow Priest in WoW Forever (duel guide)" },
  { id: "J1vio6u7vx8", date: "2026-12-01", views: 63811, channel: "MyBigBlaze", lang: "en", topic: "pve", title: "The Only Ret Paladin Seal Twisting Guide You Need à WoW Forever" },
  { id: "Sr2YpxzYaYw", date: "2026-12-19", views: 63742, channel: "Squishei", lang: "en", topic: "pve", raid: true, title: "Sonya Darkhallow Guide - Barrow Deeps Raid - WoW: Forever" },
  { id: "AvYpOvrEDqA", date: "2026-11-27", views: 56447, channel: "hammerdance", lang: "en", topic: "pve", title: "Everything You NEED to Do Before Raids in WoW Forever" },
  { id: "TVnoBjIPPv8", date: "2026-12-17", views: 39387, channel: "Raven", lang: "en", topic: "pve", raid: true, title: "Barrow Deeps Raid Guide: All 8 Bosses (Post-Nerf) - Wow Forever" },
  { id: "NGQBq_RfqH4", date: "2026-11-27", views: 28146, channel: "GrindilowTV English", lang: "en", topic: "pve", title: "AFFLICTION WARLOCK TOP DPS IN DUNGEONS! COMPLETE COMBOS & UTILITY GUIDE - WoW Forever" },
  { id: "C3CtkgQ1m8s", date: "2026-12-18", views: 27318, channel: "MrBruenj", lang: "en", topic: "pve", title: "WoW Forever Rogue Raid Guide: Builds, Rotation, Consumeables & BiS Gear" },
  { id: "N8KWKHe4OzY", date: "2026-11-04", views: 26030, channel: "Yexiuu", lang: "fr", topic: "pve", title: "WOW FOREVER - TOUT SAVOIR SUR LES MéTIERS (nouveautés, choix par classe et tierlist)" },
  { id: "QLCmkyN6DB0", date: "2026-12-10", views: 17613, channel: "Kami Labs", lang: "fr", topic: "pve", raid: true, title: "ONYXIA sur WoW Forever : le guide complet en 5 minutes" },
  { id: "EGT5svL7PF4", date: "2026-11-17", views: 16643, channel: "Le Gobelin Malin", lang: "fr", topic: "pve", title: "WoW Forever : le guide complet du prêtre (talents, spés, rotation)" },
  { id: "4edDPhPbpKA", date: "2026-12-13", views: 15157, channel: "Kami Labs", lang: "fr", topic: "pve", raid: true, title: "Profondeurs des Saisons : les 5 boss expliqués (WoW Forever) Partie 1" },
  { id: "JHYlSuO_dJI", date: "2026-11-16", views: 287974, channel: "RageGamingVideos", lang: "en", topic: "economy", title: "WoW Forever - The BIG Secret to Being RICH While Leveling - Best ALL Class & Profession Gold Guide!" },
  { id: "5zZQ0s79Bc0", date: "2026-11-01", views: 251967, channel: "SignsOfKelani", lang: "en", topic: "economy", title: "The BEST Professions To Level With For Every Class In WoW Forever" },
  { id: "EVOFxlKYt1Q", date: "2026-12-06", views: 165865, channel: "RageGamingVideos", lang: "en", topic: "economy", title: "WoW Forever - The Real Best Profession in Game Tested - New OP Professions Gold Gear Ranking & More!" },
  { id: "55VvsxupJb8", date: "2026-11-24", views: 113567, channel: "Boophie", lang: "en", topic: "economy", title: "WoW Forever Professions Guide: All 12 Professions, Levelling Costs and Gold" },
  { id: "SamP2mcbCxI", date: "2026-12-16", views: 93157, channel: "Boophie", lang: "en", topic: "economy", title: "WoW Forever Gold Making Explained (Every Method)" },
  { id: "I8rqqc2XedY", date: "2026-11-25", views: 76254, channel: "Bryoal", lang: "en", topic: "leveling", title: "Priest Healing Guide for WoW Forever Leveling Dungeons" },
  { id: "8KAWUoAX5kQ", date: "2026-11-25", views: 54935, channel: "Boophie", lang: "en", topic: "economy", title: "Everything You Need to Know About Alchemy in WoW Forever" },
  { id: "Ku2KAUuD55w", date: "2026-12-11", views: 42181, channel: "Boophie", lang: "en", topic: "economy", title: "Every WoW Forever Profession Ranked by Gold" },
  { id: "9alahTQwAy0", date: "2026-11-28", views: 37263, channel: "Medieval Marty", lang: "en", topic: "economy", title: "WoW Forever Prepare For Raiding Guide: Everything You Need To Know" },
  { id: "ERwM3_KKFMI", date: "2026-12-21", views: 36512, channel: "Studen Albatroz", lang: "en", topic: "economy", title: "i LOVE This Forever Goldfarm In Hyjal! 1 Hour Results" },
  { id: "I2WAT9VhgDw", date: "2026-11-19", views: 30576, channel: "Boophie", lang: "en", topic: "economy", title: "WoW Forever Profession Cooldowns: Which Ones Make the Most Gold?" },
  { id: "RLetsoMnxyE", date: "2026-12-06", views: 27135, channel: "Zalidan", lang: "fr", topic: "economy", title: "Les meilleurs métiers WoW Forever quand on joue peu" },
  { id: "1Bb0WsSk5ok", date: "2026-12-22", views: 25681, channel: "HitCapped", lang: "en", topic: "leveling", title: "Warrior Leveling Is Absurd Right Now in WoW: Forever" },
  { id: "Er_cco-0qTg", date: "2026-12-19", views: 25117, channel: "Praeturian", lang: "en", topic: "economy", title: "Best Gold Farms in WoW Forever - How I Made 4,367 Gold" },
  { id: "H6HXJ-a1dqc", date: "2026-11-22", views: 17994, channel: "Zalidan", lang: "fr", topic: "economy", title: "Quels métiers choisir sur WoW Forever ? (Ce que la sortie a changé)" },
  { id: "5Pu7rMydM4w", date: "2026-12-12", views: 14258, channel: "Youby4", lang: "fr", topic: "economy", title: "WoW Forever : 3 SPOTS de FARM GOLD en Donjon ! - Guide complet & astuces" },
  { id: "7wCSSIQ6VJE", date: "2026-12-10", views: 106115, channel: "WoW Campfire", lang: "en", topic: "pvp", title: "Want to PvP in WoW Forever? Watch This First" },
  { id: "8eD38ICLJaU", date: "2026-11-12", views: 81901, channel: "Toleduck", lang: "en", topic: "pvp", title: "40-49 Shadow Priest PvP Is Way Too Much Fun in WoW Forever (Full Battleground)" },
  { id: "48o-wo8hu2M", date: "2026-12-10", views: 58134, channel: "We Ding Again", lang: "en", topic: "pvp", title: "The Truth About The Rank 14 Grind in WoW Forever" },
  { id: "GgH2s6QxxIk", date: "2026-12-18", views: 41885, channel: "Skill Capped WoW PvP Guides", lang: "en", topic: "pvp", title: "What Class Should You Try NEXT in WoW Forever PvP?" },
  { id: "8x0Q-OR2uo8", date: "2026-11-20", views: 28081, channel: "Mehr Sieglinde", lang: "de", topic: "pvp", title: "Dein kurzer Forever PvP Guide fér Equipfarm, Rangpunkte, Ehrepunkte, R14, Weekly PvP und Mehr!" },
  { id: "PjtC5eSVl70", date: "2026-12-14", views: 27691, channel: "Partywaffles", lang: "en", topic: "pvp", title: "WoW Forever 60 Paladin PvP Guide (HYBRID & SHOCKADIN)" },
  { id: "KLt9fwgRFIE", date: "2026-12-09", views: 12618, channel: "Zalidan", lang: "fr", topic: "pvp", title: "Monter en BG sur WoW Forever : est-ce que ça vaut le coup ?" },
];

/**
 * The videos of a topic for a page language: that language first, the others only to fill up to `min`, best viewed first,
 * and at most `perChannel` per channel so that one channel never takes the whole row.
 */
export function pickForeverVideos(topic: ForeverVideoTopic | "raid", lang: string, opts: { limit: number; min?: number; perChannel?: number }): ForeverVideo[] {
  const { limit, min = 4, perChannel = 2 } = opts;
  const pool = FOREVER_VIDEO_LIST.filter((v) => (topic === "raid" ? v.raid : v.topic === topic)).sort((a, b) => b.views - a.views);
  const count = new Map<string, number>();
  const take = (list: ForeverVideo[], out: ForeverVideo[], max: number) => {
    for (const v of list) {
      if (out.length >= max) break;
      if ((count.get(v.channel) ?? 0) >= perChannel) continue;
      count.set(v.channel, (count.get(v.channel) ?? 0) + 1);
      out.push(v);
    }
  };
  const mine: ForeverVideo[] = [];
  take(pool.filter((v) => v.lang === lang), mine, limit);
  if (mine.length < min) take(pool.filter((v) => v.lang !== lang), mine, Math.min(limit, min));
  return mine;
}
