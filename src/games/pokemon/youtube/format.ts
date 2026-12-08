// The format a Pokémon video is about, judged from its title. Duo (Champions, 4 of 6 Pokémon) comes first because
// it is the priority; VGC is kept apart from Champions on purpose: a VGC video is not a Champions video.

export const FORMATS = ["duo", "solo", "vgc"] as const;
export type PokemonFormat = (typeof FORMATS)[number];
export const isFormat = (v: unknown): v is PokemonFormat => typeof v === "string" && (FORMATS as readonly string[]).includes(v);

const DUO = /\b(?:duo|doubles?|2v2|champions? (?:double|duo)|double battles?)\b/i;
const SOLO = /\b(?:solo|singles?|1v1|3v3|master ?ball|ranked singles)\b/i;
const VGC = /\bvgc\b|regulation [a-z]\b|r[ée]glementation [a-z]\b|\breg(?:ulation)? ?[a-z]\b/i;

/** The format of a video, or undefined when its title does not say. */
export function formatOf(title: string): PokemonFormat | undefined {
  if (DUO.test(title)) return "duo";
  if (SOLO.test(title)) return "solo";
  if (VGC.test(title)) return "vgc";
  return undefined;
}
