// Leaguepedia (lol.fandom.com), the League of Legends wiki: its Cargo tables answer as JSON, no key.
// Content under CC BY-SA 3.0, so every page that shows it names the source.
// https://lol.fandom.com/wiki/Help:Leaguepedia_API

const API = "https://lol.fandom.com/api.php";
const UA = "1DIFF (onediff.app; site non commercial)";

export type Row = Record<string, string>;

/** Cargo answers: columns with a space in their name come back with an underscore swapped for a space. */
export const col = (r: Row, name: string) => r[name] ?? r[name.replace(/_/g, " ")] ?? "";

/** Requests leave one after the other, at least GAP ms apart: the wiki rate-limits bursts, and a page makes several. */
const GAP = 1500;
let line: Promise<unknown> = Promise.resolve();
let last = 0;
function inLine<T>(job: () => Promise<T>): Promise<T> {
  const run = line.then(async () => {
    const wait = last + GAP - Date.now();
    if (wait > 0) await new Promise((r) => setTimeout(r, wait));
    try {
      return await job();
    } finally {
      last = Date.now();
    }
  });
  line = run.catch(() => undefined);
  return run;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function get<T>(params: Record<string, string>, retries = 2): Promise<T> {
  const q = new URLSearchParams({ format: "json", ...params });
  const res = await inLine(() => fetch(`${API}?${q}`, { cache: "no-store", headers: { "User-Agent": UA, "Accept-Encoding": "gzip" } }));
  if (!res.ok) throw new Error(`Leaguepedia ${res.status}`);
  const j = (await res.json()) as T & { error?: { code?: string; info?: string } };
  if (j.error) {
    // Rate limited: wait for the window to pass, then try again.
    if (j.error.code === "ratelimited" && retries > 0) {
      await sleep(8000);
      return get<T>(params, retries - 1);
    }
    throw new Error(`Leaguepedia ${j.error.code ?? "erreur"}`);
  }
  return j;
}

/** A Cargo query, every page of it (500 rows at a time), one request after the other: the wiki asks API users not to go in parallel. */
export async function cargo(params: Record<string, string>, maxRows = 5000): Promise<Row[]> {
  const out: Row[] = [];
  for (let offset = 0; offset < maxRows; offset += 500) {
    const j = await get<{ cargoquery?: { title: Row }[] }>({ action: "cargoquery", limit: "500", offset: String(offset), ...params });
    const rows = (j.cargoquery ?? []).map((r) => r.title);
    out.push(...rows);
    if (rows.length < 500) break;
  }
  return out;
}

/** Wiki file names → direct picture addresses (96 px wide), 50 files per request. */
export async function fileUrls(files: string[], width = 96): Promise<Map<string, string>> {
  const out = new Map<string, string>();
  const names = [...new Set(files.filter(Boolean))];
  for (let i = 0; i < names.length; i += 50) {
    const chunk = names.slice(i, i + 50);
    const j = await get<{ query?: { pages?: Record<string, { title: string; imageinfo?: { thumburl?: string; url?: string }[] }> } }>({
      action: "query",
      prop: "imageinfo",
      iiprop: "url",
      iiurlwidth: String(width),
      titles: chunk.map((f) => `File:${f}`).join("|"),
    });
    for (const p of Object.values(j.query?.pages ?? {})) {
      const info = p.imageinfo?.[0];
      const url = info?.thumburl ?? info?.url;
      // The API writes the title with spaces and the first letter capitalised: match back on a loose key.
      if (url) out.set(fileKey(p.title.replace(/^File:/, "")), url);
    }
  }
  return out;
}

export const fileKey = (name: string) => name.replace(/_/g, " ").trim().toLowerCase();

/** A wiki text value for a Cargo "where": quotes escaped. */
export const sql = (v: string) => `"${v.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`;
