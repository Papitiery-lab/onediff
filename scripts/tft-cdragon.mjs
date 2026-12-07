// Refreshes the TFT data that Data Dragon does not hold, from CommunityDragon (run by hand after a patch):
//   node scripts/tft-cdragon.mjs
// - items.<lang>.json: recipes and descriptions of the items (valid whatever the set);
// - set.<lang>.json: champions (traits, ability, stats) and traits of the CURRENT set, only when CommunityDragon
//   already publishes it (it lags a few days behind Data Dragon after a new set). Otherwise { set: null }.
// Behind the cloud proxy, run with NODE_USE_ENV_PROXY=1.
import { writeFileSync } from "node:fs";

const UA = { "User-Agent": "1DIFF (https://onediff.app; github.com/Papitiery-lab/onediff)" };
const out = new URL("../src/games/tft/data/", import.meta.url);
const LANGS = { fr: "fr_fr", en: "en_us" };

const ddVersion = (await (await fetch("https://ddragon.leagueoflegends.com/api/versions.json")).json())[0];
const dd = await (await fetch(`https://ddragon.leagueoflegends.com/cdn/${ddVersion}/data/en_US/tft-champion.json`)).json();
const first = Object.values(dd.data)[0]?.id ?? "";
const current = Number(process.env.TFT_SET) || Number(first.match(/^DA_(\d+)_/)?.[1] ?? first.match(/(\d+)$/)?.[1]) || null;
console.log("Data Dragon", ddVersion, "set", current);

const num = (v) => (typeof v === "number" ? Math.round(v * 1000) / 1000 : undefined);
const png = (p) => `https://raw.communitydragon.org/latest/game/${p.toLowerCase().replace(/\.tex$/, ".png")}`;

for (const [lang, code] of Object.entries(LANGS)) {
  const res = await fetch(`https://raw.communitydragon.org/latest/cdragon/tft/${code}.json`, { headers: UA });
  if (!res.ok) throw new Error(`CommunityDragon ${res.status}`);
  const cd = await res.json();

  const items = {};
  for (const i of cd.items) {
    if (!i.apiName?.startsWith("TFT_Item_") || i.isAugment || !i.name) continue;
    items[i.apiName] = {
      name: i.name,
      desc: i.desc ?? "",
      composition: i.composition ?? [],
      effects: Object.fromEntries(Object.entries(i.effects ?? {}).filter(([k, v]) => !k.startsWith("{") && num(v) !== undefined).map(([k, v]) => [k, num(v)])),
      icon: i.icon ? png(i.icon) : null,
    };
  }
  writeFileSync(new URL(`items.${lang}.json`, out), JSON.stringify(items));

  // The current set: the base mutator "TFTSet<N>" (not the PVE, PAIRS or event variants).
  const s = current ? cd.setData.find((x) => x.mutator === `TFTSet${current}`) : null;
  const set = s
    ? {
        set: current,
        champions: s.champions
          .filter((c) => c.cost >= 1 && c.traits?.length)
          .map((c) => ({
            name: c.name,
            cost: c.cost,
            traits: c.traits,
            ability: c.ability ? { name: c.ability.name, desc: c.ability.desc, variables: (c.ability.variables ?? []).map((v) => ({ name: v.name, value: (v.value ?? []).slice(1, 4).map(num) })) } : null,
            stats: c.stats ? { hp: c.stats.hp, mana: c.stats.mana, initialMana: c.stats.initialMana, armor: c.stats.armor, magicResist: c.stats.magicResist, damage: c.stats.damage, attackSpeed: num(c.stats.attackSpeed), range: c.stats.range, critChance: num(c.stats.critChance) } : null,
          })),
        traits: s.traits.map((t) => ({ name: t.name, desc: t.desc, tiers: t.effects.filter((e) => e.maxUnits < 100).map((e) => e.minUnits) })),
      }
    : { set: null };
  writeFileSync(new URL(`set.${lang}.json`, out), JSON.stringify(set));
  console.log(lang, "items", Object.keys(items).length, "set", set.set, set.champions?.length ?? 0);
}
