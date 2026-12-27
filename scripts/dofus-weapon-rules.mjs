/** Adds to a weapon what DofusDB knows of its aim: `l` in a line only, `d` diagonals count too, `z` its zone when larger than one cell. */
export function weaponRules(w, d) {
  if (d.castInLine) w.l = 1;
  if (d.castInDiagonal) w.d = 1;
  const zone = /^[A-Z]\d*/.exec(d.type?.rawZone ?? "")?.[0];
  if (zone && zone !== "P") w.z = zone;
}
