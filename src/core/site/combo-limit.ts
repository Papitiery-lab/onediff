/**
 * Pages whose content depends on a combination typed in the address (civilizations, units, maps): every new combination is a
 * page to compute that nothing could have cached. 29/12: a flood of /aoe4/outils/compositions?n1=…&e1=…, a different
 * combination each time (up to 4 300 a minute, 97 % refused), filled the memory in 2-3 minutes and the safety net restarted
 * the site in a loop. Real visitors send a handful of these a minute across the whole site, so a shared ceiling per 10 s is
 * invisible to them and stops a flood before the page is rendered. Pages without a query string are never counted.
 */
const COMBO_PATH = /^(?:\/en)?\/aoe4\/outils\/(?:compositions|matchups|simulateur|production|arbre|cartes)\/?$/;
const WINDOW_MS = 10_000;
export const COMBO_MAX_PER_WINDOW = 40;

let windowStart = 0;
let count = 0;

export function comboLimited(pathname: string, search: string, now: number): boolean {
  if (search === "" || search === "?" || !COMBO_PATH.test(pathname)) return false;
  if (now - windowStart >= WINDOW_MS) {
    windowStart = now;
    count = 0;
  }
  count++;
  return count > COMBO_MAX_PER_WINDOW;
}

/** For tests. */
export function resetComboLimit(): void {
  windowStart = 0;
  count = 0;
}
