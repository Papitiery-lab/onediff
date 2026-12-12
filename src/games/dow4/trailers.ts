import type { FactionId } from "./codex";

/**
 * The official faction trailers, shown through YouTube's own player (nothing is copied from the game's art).
 * Ids read on YouTube on 2026-12-12, from the channels "Dawn of War IV" and "Deep Silver".
 */
export const TRAILERS: Record<FactionId, { id: string; title: string }> = {
  sm: { id: "hy8qn3VqYiE", title: "Warhammer 40,000: Dawn of War IV, Space Marines faction trailer" },
  ork: { id: "cpfup0be_c8", title: "Warhammer 40,000: Dawn of War IV, Orks faction trailer" },
  nec: { id: "VfL5zrHM4DQ", title: "Warhammer 40,000: Dawn of War IV, Necron faction trailer" },
  adm: { id: "-wwNzO4XpJY", title: "Warhammer 40,000: Dawn of War IV, Adeptus Mechanicus faction trailer" },
};
