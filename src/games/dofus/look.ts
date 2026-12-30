import { DOFUS_ANKAMA_CHARACTERS, DOFUS_REAL_FIGURES } from "@/core/site/features";

/**
 * The colours a class wears by default in the game (breeds, "maleColors" / "femaleColors"): skin, hair, then four for the clothes.
 * They only tint the character we draw ourselves on the sheet.
 */
export type Look = [skin: string, hair: string, main: string, trim: string, detail: string, legs: string];
export const LOOKS: Record<string, { m: Look; f?: Look }> = {
  feca: { m: ["#e59b68", "#773f29", "#d8742e", "#496352", "#512a15", "#5b5243"] },
  osamodas: { m: ["#da9566", "#e0ce9f", "#368180", "#494136", "#ffac2d", "#bea977"] },
  enutrof: { m: ["#d18c5e", "#f1e0ae", "#2f352e", "#da983c", "#773f29", "#988665"], f: ["#f8ac79", "#eddba9", "#303630", "#dd8400", "#773f29", "#eddba9"] },
  sram: { m: ["#d8c789", "#eadec0", "#346d8e", "#5e4320", "#a38051", "#e5e4c2"], f: ["#da9566", "#eadec0", "#346d8e", "#5e4320", "#346d8e", "#e5e4c2"] },
  xelor: { m: ["#82795d", "#f0d2b1", "#1d5a86", "#663c20", "#e58900", "#e58900"], f: ["#82795d", "#ddc494", "#1d5a86", "#663c20", "#e58900", "#beb9a9"] },
  ecaflip: { m: ["#e0ce9f", "#e78638", "#ef6b24", "#539997", "#754e32", "#df8500"] },
  eniripsa: { m: ["#da9566", "#773f29", "#d5962c", "#485247", "#684711", "#a6711e"], f: ["#e59b68", "#e4d4b8", "#db3f33", "#dcd0b8", "#958920", "#95661a"] },
  iop: { m: ["#efa06c", "#e97a21", "#e0dac1", "#ba2b3c", "#076381", "#bda976"], f: ["#e59b68", "#e97a21", "#e0dac1", "#ba2b3c", "#ba2b3c", "#b7b094"] },
  cra: { m: ["#e59b68", "#db7933", "#756f2b", "#845f18", "#8f5203", "#fa950f"], f: ["#e59b68", "#db7933", "#756f2b", "#8f5203", "#8f5203", "#fa950f"] },
  sadida: { m: ["#8e5b21", "#799114", "#f2d6a1", "#775429", "#f2d6a1", "#f2d6a1"], f: ["#bb6b2e", "#799114", "#e4ca98", "#a37238", "#e8d2a4", "#e8d2a4"] },
  sacrieur: { m: ["#e59b68", "#f28f39", "#7e752a", "#852a34", "#fa950f", "#76422c"] },
  pandawa: { m: ["#ccc1a6", "#515430", "#972133", "#343d23", "#ddc494", "#972133"], f: ["#ccc1a6", "#515430", "#972133", "#972133", "#ddc494", "#972133"] },
  roublard: { m: ["#e59b68", "#147672", "#3b4339", "#ef9c00", "#6c522c", "#beb9a9"] },
  zobal: { m: ["#ed9f6a", "#961629", "#4a3623", "#1c5150", "#b4a76f", "#d6cdaf"] },
  steamer: { m: ["#e19b6c", "#e5cdb9", "#3b3e33", "#ae6c25", "#a79b6d", "#7b9a96"] },
  eliotrope: { m: ["#f5dcc9", "#99b2bd", "#7d4a38", "#ffd3aa", "#2473c1", "#c5b78e"] },
  huppermage: { m: ["#f5bc86", "#fad79e", "#28a5aa", "#e5f8d1", "#fdf6ec", "#ffac2d"], f: ["#f5bc86", "#fad79e", "#28a5aa", "#ccdebb", "#f3f2ee", "#ffac2d"] },
  ouginak: { m: ["#95784a", "#986e15", "#7b3f1f", "#3e4939", "#c45c0b", "#f4a20b"], f: ["#927649", "#c68e1c", "#7b3f1f", "#3e4939", "#944608", "#ffaf37"] },
  forgelance: { m: ["#e59b68", "#773f29", "#414141", "#e9d7aa", "#879595", "#403d3f"] },
  bellaphone: { m: ["#d6e9b2", "#24af6e", "#84a259", "#70bd9e", "#c5b86d", "#aca161"] },
};
/** Before a class is chosen: a plain adventurer. */
export const NO_LOOK: Look = ["#e0a77c", "#6b4a35", "#8a8fa3", "#5d6178", "#b9bdcc", "#4c5063"];
export const lookOf = (slug: string, sex: "m" | "f"): Look => (sex === "f" && LOOKS[slug]?.f) || LOOKS[slug]?.m || NO_LOOK;

/**
 * Ankama's own picture of a class, on Ankama's image server (the one its online encyclopedia uses): one file per class, the woman on the
 * left half and the man on the right half. Loaded from there by the browser, never copied to 1DIFF.
 */
const ART_ID: Record<string, number> = { feca: 1, osamodas: 2, enutrof: 3, sram: 4, xelor: 5, ecaflip: 6, eniripsa: 7, iop: 8, cra: 9, sadida: 10, sacrieur: 11, pandawa: 12, roublard: 13, zobal: 14, steamer: 15, eliotrope: 16, huppermage: 17, ouginak: 18, forgelance: 20, bellaphone: 21 };
const [ART_W, ART_H] = [345, 385];
export function officialArt(slug: string, sex: "m" | "f") {
  const id = ART_ID[slug];
  if (!DOFUS_ANKAMA_CHARACTERS || !id) return null;
  return {
    src: `https://static.ankama.com/dofus/ng/modules/mmorpg/encyclopedia/unity/breeds/assets/breeds/sprite${id}.png`,
    width: ART_W, height: ART_H,
    viewBox: `${sex === "f" ? 0 : ART_W / 2} 0 ${ART_W / 2} ${ART_H}`,
  };
}

/**
 * Where the hat and the shield sit on each of those pictures (every pose is different): forehead x, y, then shield hand x, y, for the
 * woman and for the man. Measured by eye on the pictures, in their own pixels.
 */
type Hold = [headX: number, headY: number, handX: number, handY: number];
export const ART_HOLDS: Record<string, { f: Hold; m: Hold }> = {
  feca: { f: [72, 55, 115, 220], m: [98, 50, 139, 190] },
  osamodas: { f: [72, 70, 105, 235], m: [94, 60, 132, 215] },
  enutrof: { f: [68, 80, 105, 215], m: [97, 60, 132, 215] },
  sram: { f: [80, 55, 110, 210], m: [90, 55, 137, 185] },
  xelor: { f: [78, 90, 105, 220], m: [90, 85, 127, 215] },
  ecaflip: { f: [75, 65, 112, 225], m: [102, 65, 139, 210] },
  eniripsa: { f: [68, 105, 102, 250], m: [92, 100, 132, 235] },
  iop: { f: [68, 85, 112, 235], m: [97, 70, 132, 220] },
  cra: { f: [72, 75, 110, 240], m: [95, 60, 132, 220] },
  sadida: { f: [75, 70, 115, 210], m: [95, 60, 137, 210] },
  sacrieur: { f: [74, 58, 112, 225], m: [97, 55, 139, 210] },
  pandawa: { f: [75, 65, 112, 225], m: [105, 55, 137, 205] },
  roublard: { f: [82, 65, 115, 220], m: [97, 60, 137, 190] },
  zobal: { f: [80, 65, 110, 220], m: [102, 60, 137, 205] },
  steamer: { f: [75, 65, 115, 220], m: [97, 50, 137, 205] },
  eliotrope: { f: [80, 65, 105, 230], m: [97, 60, 132, 215] },
  huppermage: { f: [82, 70, 120, 220], m: [99, 60, 132, 210] },
  ouginak: { f: [80, 55, 112, 230], m: [95, 45, 137, 220] },
  forgelance: { f: [78, 80, 110, 240], m: [102, 70, 137, 210] },
  bellaphone: { f: [78, 65, 108, 220], m: [99, 60, 137, 205] },
};

/** The moves of a real character picture: rest of the class, a blow, a hit, and a still picture. */
export type FigureMove = "repos" | "attaque" | "coup" | "fixe" | "fixe-hd";
const FIGURES_BASE = (process.env.NEXT_PUBLIC_DOFUS_FIGURES_URL ?? "https://media.onediff.app/dofus-personnages").replace(/\/+$/, "");
/** Where the real picture of a class stands (one file per class, sex and move), or null when they are off or the class is unknown. */
export function figureUrl(slug: string, sex: "m" | "f", move: FigureMove = "repos"): string | null {
  if (!DOFUS_REAL_FIGURES || !ART_ID[slug]) return null;
  return `${FIGURES_BASE}/${slug}-${sex}-${move}.webp`;
}
