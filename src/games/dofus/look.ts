import { DOFUS_ANKAMA_ART } from "@/core/site/features";

/**
 * The colours a class wears by default in the game (DofusDB, "maleColors" / "femaleColors"): skin, hair, then four for the clothes.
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
  if (!DOFUS_ANKAMA_ART || !id) return null;
  return {
    src: `https://static.ankama.com/dofus/ng/modules/mmorpg/encyclopedia/unity/breeds/assets/breeds/sprite${id}.png`,
    width: ART_W, height: ART_H,
    viewBox: `${sex === "f" ? 0 : ART_W / 2} 0 ${ART_W / 2} ${ART_H}`,
  };
}
