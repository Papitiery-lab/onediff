/**
 * Adds to a weapon what the raw files say of its aim: `l` in a line only, `d` diagonals count too, `z` its zone when larger than one cell
 * and `s` how many times the damage drops by 10% away from the aimed cell. The zone of a type reads "V1,10,2": shape V, size 1,
 * 10% less per cell, twice at most (or "X1,0,10,1" when it also has a smallest size).
 */
export function weaponRules(w, d) {
  if (d.castInLine) w.l = 1;
  if (d.castInDiagonal) w.d = 1;
  const [zone, ...rest] = (d.type?.rawZone ?? "P").split(",");
  if (zone === "P") return;
  const [step, most] = rest.slice(-2).map(Number);
  if (step !== 10) throw new Error(`Weapon ${d.id}: the damage drops by ${step}%, the Poutch only knows 10%`);
  w.z = zone;
  w.s = most;
}
