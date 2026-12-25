/**
 * A text of the game without its interface codes: icons (|A:…|a, |T…|t) and colours (|cffffffff or the named |cnIQ4: … |r). The coloured text
 * itself is kept. Pure.
 */
export const cleanGameText = (s: string): string =>
  s
    .replace(/\|A:[^|]*\|a|\|T[^|]*\|t/g, "")
    .replace(/\|cn[^:|]*:|\|c[0-9a-fA-F]{8}|\|r/g, "")
    .replace(/[\s\u00a0]+/g, " ")
    .trim();
