/**
 * Number of creator tips in the served HTML of the advice pages (one source video link per tip): the same before and after any layout work.
 * BASE=http://localhost:3000 node scripts/count-tips.mjs   → "path<TAB>count" lines.
 */
const BASE = process.env.BASE ?? "http://localhost:3000";
const PAGES = ["/wow/conseils/pvp", "/wow/conseils/death-knight", "/wow/forever/meta", "/wow/forever/meta/pvp", "/wow/forever/guides/niveau", "/wow/forever/guides/boss", "/wow/forever/guides/pvp", "/wow/mythique-plus", "/aoe4/conseils", "/pokemon-champions/conseils"];
for (const p of [...PAGES, ...(process.env.EXTRA ? process.env.EXTRA.split(",") : [])]) {
  const res = await fetch(BASE + p, { headers: { cookie: "1diff_sid=x" } }).catch(() => null);
  if (!res || !res.ok) { console.log(`${p}\t${res?.status ?? "err"}`); continue; }
  const html = await res.text();
  console.log(`${p}\t${(html.match(/href="https:\/\/youtu\.be\/[^"]+"/g) ?? []).length}`);
}
