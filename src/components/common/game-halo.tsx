import { soonGameAt } from "@/games/soon/catalog";

/** The glow of the game's colour behind a page title: gold for AoE IV, blue for LoL, the brand orange elsewhere. */
export function haloColor(path: string) {
  if (path.startsWith("/lol")) return "rgb(42 167 201 / 0.45)";
  if (path.startsWith("/aoe4")) return "rgb(227 162 26 / 0.3)";
  if (path.startsWith("/sc2")) return "rgb(111 168 220 / 0.35)";
  if (path.startsWith("/pokemon-champions")) return "rgb(255 111 181 / 0.35)";
  if (path.startsWith("/wow/forever")) return "rgb(47 191 143 / 0.4)";
  if (path.startsWith("/wow")) return "rgb(79 125 255 / 0.4)";
  if (path.startsWith("/dow4")) return "rgb(226 85 47 / 0.38)";
  if (path.startsWith("/hots")) return "rgb(53 208 224 / 0.4)";
  if (path.startsWith("/tft")) return "rgb(155 107 255 / 0.4)";
  const soon = soonGameAt(path);
  if (soon) return `${soon.glow}59`;
  return "rgb(255 143 31 / 0.24)";
}

export function GameHalo({ path }: { path: string }) {
  return (
    <div
      className={`absolute inset-0 ${path.startsWith("/lol") ? "halo-lol" : ""}`}
      style={{ background: `radial-gradient(42% 90% at max(4rem, calc(50% - 26rem)) 0%, ${haloColor(path)} 0%, transparent 100%)` }}
    />
  );
}
