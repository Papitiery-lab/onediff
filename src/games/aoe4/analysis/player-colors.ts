/**
 * The in-game colours of the players (summary.playerColor, from 0: blue, red, yellow, green, teal,
 * purple, orange, pink; checked on aoe4world's own timeline). The charts use them, one colour
 * per player and no dash patterns (Martin, 06/12), and the viewer is always orange: a player who
 * had orange in the game takes the viewer's colour instead.
 */
export const GAME_COLORS = ["#2f7bff", "#e5392f", "#f2c315", "#3fc24a", "#1fc7c7", "#9b4dff", "#ff8f1f", "#ff6fb5"] as const;
export const ORANGE = 6;

const valid = (c: number | undefined): c is number => typeof c === "number" && c >= 0 && c < GAME_COLORS.length;

export function colorsFor(players: { profileId: number; color?: number }[], viewer: number): Map<number, string> {
  const mineOwn = players.find((p) => p.profileId === viewer)?.color;
  const wanted = new Map<number, number | null>();
  for (const p of players) {
    if (p.profileId === viewer) wanted.set(p.profileId, ORANGE);
    else if (p.color === ORANGE) wanted.set(p.profileId, valid(mineOwn) ? mineOwn : null);
    else wanted.set(p.profileId, valid(p.color) ? p.color : null);
  }
  const used = new Set<number>();
  const out = new Map<number, string>();
  for (const p of players) {
    let c = wanted.get(p.profileId) ?? null;
    if (c === null || used.has(c)) c = GAME_COLORS.findIndex((_, i) => !used.has(i) && i !== ORANGE);
    if (c < 0) c = GAME_COLORS.findIndex((_, i) => !used.has(i));
    used.add(c);
    out.set(p.profileId, GAME_COLORS[c]);
  }
  return out;
}
