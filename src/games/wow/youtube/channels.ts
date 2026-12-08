import type { CreatorChannel } from "@/core/youtube/channel-feed";

/**
 * WoW creators whose latest videos 1DIFF shows (public RSS feeds, no key). Ids read on Martin's YouTube
 * subscriptions page and on the channels' own pages on 2026-12-07; the ones with only a `handle` come from
 * Martin's list of 2026-12-08 (cloud blocked from YouTube: the handle is a guess, looked up once in production
 * and checked against the channel's name, so a wrong one leaves the channel out).
 *
 * Retail and WoW Forever are never mixed: Retail channels drop titles naming another version, and Forever
 * channels keep only titles naming Forever. `groups` = the sections the channel covers:
 * pvp, mplus (Mythic+), raid; Forever has pvp and pve.
 */
const NOT_RETAIL = "classic|forever|\\bsod\\b|season of discovery|hardcore|\\bera\\b|\\bhc\\b|cataclysm|\\bmop\\b|mists of pandaria|wotlk|wrath|\\btbc\\b|burning crusade|anniversary|vanilla";
const FOREVER = "wow forever|wowforever|\\bforever\\b";

const retail = (c: CreatorChannel): CreatorChannel => ({ version: "retail", skip: NOT_RETAIL, ...c });
const forever = (c: CreatorChannel): CreatorChannel => ({ version: "forever", only: FOREVER, ...c });

export const WOW_CHANNELS: CreatorChannel[] = [
  // Retail, both modes or unspecified.
  retail({ id: "UCJfn3qHQ-Qy4xQDtSW3XT5Q", name: "Skill Capped WoW PvP", lang: "en", groups: ["pvp"] }),
  retail({ id: "UC5Tt4zKa966fxKt3rHiYXug", name: "Skill Capped WoW M+", lang: "en", groups: ["mplus"] }),
  retail({ id: "UCyf0SCaSGhKpvI_azfvidUw", name: "Marcelian & Flame", lang: "en", groups: ["mplus", "raid"] }),
  retail({ id: "UCiWFHBP-d3GNxg_U3NYJKyg", name: "Bajheera", lang: "en", groups: ["pvp"] }),
  retail({ id: "UCJRsrXVPx3awXJX6WkFz4Dw", name: "Method", lang: "en", groups: ["raid", "mplus"] }),
  retail({ id: "UCL1w_mREZgr1NXpRz_i088Q", name: "Venruki", lang: "en", groups: ["pvp"] }),
  retail({ id: "UCobP8-RBCEPh4Bzsm02BNFQ", name: "Dalaran Gaming", lang: "fr", groups: ["pvp", "mplus", "raid"] }),
  retail({ id: "UCUgcR_zoRFDRnRvxr6awSYA", name: "PersimmonPvP", lang: "en", groups: ["pvp"] }),
  retail({ id: "UCbLj9QP9FAaHs_647QckGtg", name: "World of Warcraft", lang: "en", groups: ["pvp", "mplus", "raid"], category: "news" }),
  retail({ id: "UCRo6mFOxHVlYEqfAewqvxqg", name: "LuuxiA", lang: "fr", groups: ["pvp", "mplus", "raid"] }),
  retail({ id: "UCAmKKcfU05H1GZYFD-JmXUQ", name: "Oonolive", lang: "fr", groups: ["mplus", "raid"] }),
  retail({ id: "UCouHAi3jWpC8lAqsoeM_zOA", name: "Regelegorila", lang: "fr", only: "wow|warcraft|donjon|m\\+|raid|extension|midnight|dragonflight|mythique", groups: ["mplus", "raid"] }),
  // Retail PvP (Martin's list, 08/12).
  retail({ handle: "Supatease", name: "Supatease", lang: "en", groups: ["pvp"] }),
  retail({ handle: "Pikaboo", name: "Pikaboo", lang: "en", groups: ["pvp"] }),
  retail({ handle: "Cdew", name: "Cdew", lang: "en", groups: ["pvp"] }),
  retail({ handle: "Xaryu", name: "Xaryu", lang: "en", groups: ["pvp"], only: "wow|warcraft|shuffle|arena|blitz|rbg|pvp" }),
  retail({ handle: "Mes", name: "Mes", lang: "en", groups: ["pvp"] }),
  retail({ handle: "Bicmex", name: "Bicmex", lang: "en", groups: ["pvp"] }),
  retail({ handle: "WorldofWarcraftEsports", name: "World of Warcraft Esports", lang: "en", groups: ["pvp", "raid", "mplus"], category: "competition", expect: "warcraft" }),
  retail({ handle: "Lapi", name: "Lapi", lang: "fr", groups: ["pvp"] }),
  retail({ handle: "WorldofWarcraftFR", name: "World of Warcraft France", lang: "fr", groups: ["pvp", "mplus", "raid"], category: "news", expect: "warcraft" }),
  // Retail PvE: Mythic+ (Martin's list, 08/12).
  retail({ handle: "Dorki", name: "Dorki", lang: "en", groups: ["mplus"] }),
  retail({ handle: "Quazii", name: "Quazii", lang: "en", groups: ["mplus"] }),
  retail({ handle: "Dratnos", name: "Dratnos", lang: "en", groups: ["mplus"] }),
  retail({ handle: "Naowh", name: "Naowh", lang: "en", groups: ["mplus"] }),
  retail({ handle: "Growl", name: "Growl", lang: "en", groups: ["mplus"] }),
  retail({ handle: "Yumytv", name: "Yumytv", lang: "en", groups: ["mplus"] }),
  retail({ handle: "Tettles", name: "Tettles", lang: "en", groups: ["mplus"] }),
  retail({ handle: "Jdotb", name: "Jdotb", lang: "en", groups: ["mplus"] }),
  retail({ handle: "Gingi", name: "Gingi", lang: "en", groups: ["mplus"] }),
  // Retail PvE: raids.
  retail({ handle: "EchoEsports", name: "Echo Esports", lang: "en", groups: ["raid"], category: "competition", expect: "echo" }),
  retail({ handle: "LiquidGuild", name: "Liquid Guild", lang: "en", groups: ["raid"], expect: "liquid" }),
  retail({ handle: "ReadyCheckPull", name: "Ready Check Pull", lang: "en", groups: ["raid"], expect: "readycheck" }),
  retail({ handle: "Hazelnuttygames", name: "Hazelnuttygames", lang: "en", groups: ["raid"] }),
  retail({ handle: "Maximum", name: "Maximum", lang: "en", groups: ["raid"] }),
  retail({ handle: "PreachGaming", name: "Preach Gaming", lang: "en", groups: ["raid", "mplus"] }),
  // Retail PvE, French.
  retail({ handle: "Yuki", name: "Yuki", lang: "fr", groups: ["pvp", "mplus", "raid"] }),
  retail({ handle: "Mamytwink", name: "Mamytwink", lang: "fr", groups: ["mplus", "raid"] }),
  retail({ handle: "Kirling", name: "Kirling", lang: "fr", groups: ["mplus", "raid"] }),
  // WoW Forever: English only for now (no reliable French catalogue found). Only titles naming Forever are kept.
  forever({ handle: "Baltha", name: "Baltha", lang: "en", groups: ["pvp", "pve"] }),
  forever({ handle: "Tiqqlethis", name: "Tiqqlethis", lang: "en", groups: ["pvp", "pve"] }),
  forever({ handle: "Omnikevfka", name: "Omnikevfka", lang: "en", groups: ["pvp", "pve"] }),
  forever({ handle: "Archeleus_TTV", name: "Archeleus_TTV", lang: "en", groups: ["pvp"], expect: "archeleus" }),
  forever({ handle: "MattHatterTV", name: "MattHatterTV", lang: "en", groups: ["pve"] }),
];
