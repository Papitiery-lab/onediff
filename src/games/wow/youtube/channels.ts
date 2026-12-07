import type { CreatorChannel } from "@/core/youtube/channel-feed";

/**
 * WoW creators whose latest videos 1DIFF shows (public RSS feeds, no key). Ids read on Martin's YouTube
 * subscriptions page and on the channels' own pages on 2026-12-07. Skill Capped has one channel per mode.
 */
export const WOW_CHANNELS: CreatorChannel[] = [
  { id: "UCJfn3qHQ-Qy4xQDtSW3XT5Q", name: "Skill Capped WoW PvP", lang: "en" },
  { id: "UC5Tt4zKa966fxKt3rHiYXug", name: "Skill Capped WoW M+", lang: "en" },
  { id: "UCyf0SCaSGhKpvI_azfvidUw", name: "Marcelian & Flame", lang: "en" },
  { id: "UCiWFHBP-d3GNxg_U3NYJKyg", name: "Bajheera", lang: "en" },
  { id: "UCJRsrXVPx3awXJX6WkFz4Dw", name: "Method", lang: "en" },
  { id: "UCL1w_mREZgr1NXpRz_i088Q", name: "Venruki", lang: "en" },
  { id: "UCobP8-RBCEPh4Bzsm02BNFQ", name: "Dalaran Gaming", lang: "en" },
  { id: "UCUgcR_zoRFDRnRvxr6awSYA", name: "PersimmonPvP", lang: "en" },
  { id: "UCbLj9QP9FAaHs_647QckGtg", name: "World of Warcraft", lang: "en" },
  { id: "UCRo6mFOxHVlYEqfAewqvxqg", name: "LuuxiA", lang: "fr" },
  { id: "UCAmKKcfU05H1GZYFD-JmXUQ", name: "Oonolive", lang: "fr" },
  { id: "UCouHAi3jWpC8lAqsoeM_zOA", name: "Regelegorila", lang: "fr", only: "wow|warcraft|donjon|m\\+|raid|extension|midnight|dragonflight|mythique" },
];
