/**
 * Forgiving search for every search field: accents and case don't matter, and a typo or two still
 * finds the name ("mangudaï" → Mangudai, "chevalier" → Chevalier, "jinxx" → Jinx).
 */

/** Lowercase, no accents, only letters, digits and single spaces. */
export function foldText(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/** Optimal string alignment distance (Levenshtein plus swapped neighbours). */
export function editDistance(a: string, b: string): number {
  const d: number[][] = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  return d[a.length][b.length];
}

/** Typos allowed for a query of this length. */
const allowed = (n: number) => (n <= 3 ? 0 : n <= 6 ? 1 : 2);

/**
 * How well `query` matches one of `names` (lower is better), or null when it doesn't.
 * 0 exact, 1 start of the name, 2 start of a word, 3 anywhere, 4+ with typos.
 */
export function matchScore(query: string, names: string[]): number | null {
  const q = foldText(query);
  if (!q) return null;
  let best: number | null = null;
  const keep = (s: number) => {
    if (best === null || s < best) best = s;
  };
  for (const raw of names) {
    const n = foldText(raw);
    if (!n) continue;
    if (n === q) return 0;
    if (n.startsWith(q)) keep(1);
    else if (n.split(" ").some((w) => w.startsWith(q))) keep(2);
    else if (n.includes(q)) keep(3);
    else {
      const max = allowed(q.length);
      if (!max) continue;
      // Compare with the start of the name and of each word, a letter longer or shorter for missing or extra letters.
      const starts = [0, ...[...n.matchAll(/ /g)].map((m) => m.index! + 1)];
      for (const s of starts)
        for (const len of [q.length - 1, q.length, q.length + 1]) {
          const d = editDistance(q, n.slice(s, s + len));
          if (d <= max) keep(4 + d + (s ? 0.5 : 0));
        }
    }
  }
  return best;
}

/** True when `query` is found as typed in one of `names` (no typo allowed): for side keywords, where a near miss is noise. */
export function matchesAsTyped(query: string, names: string[]): boolean {
  const q = foldText(query);
  return !!q && names.some((raw) => foldText(raw).includes(q));
}

/** The items that match, best first, ties in alphabetical order. */
export function fuzzyRank<T>(query: string, items: T[], names: (item: T) => string[], label: (item: T) => string, limit = 8): T[] {
  return items
    .map((item) => ({ item, score: matchScore(query, names(item)) }))
    .filter((x): x is { item: T; score: number } => x.score !== null)
    .sort((a, b) => a.score - b.score || label(a.item).localeCompare(label(b.item), "fr"))
    .slice(0, limit)
    .map((x) => x.item);
}
