// Lecture des données TFT du wiki officiel de League of Legends (Module:TFTUnitData/data et Module:TFTTraitData/data).
// Texte du wiki sous licence CC BY-SA 3.0 (voir le crédit dans le pied de page des pages TFT).
// Aucun accès réseau ici : parseLua et buildSet sont purs, pour pouvoir être testés.

/** Lit un tableau Lua `return { ... }` (chaînes, nombres, booléens, tables imbriquées, commentaires). */
export function parseLua(source) {
  let i = 0;
  const src = source.replace(/--\[\[[\s\S]*?\]\]/g, "");
  const ws = () => {
    for (;;) {
      while (i < src.length && /\s/.test(src[i])) i++;
      if (src[i] === "-" && src[i + 1] === "-") while (i < src.length && src[i] !== "\n") i++;
      else break;
    }
  };
  const value = () => {
    ws();
    const c = src[i];
    if (c === "{") return table();
    if (c === '"' || c === "'") {
      i++;
      let s = "";
      while (src[i] !== c) {
        if (src[i] === "\\") {
          i++;
          s += src[i] === "n" ? "\n" : src[i] === "t" ? "\t" : src[i];
        } else s += src[i];
        i++;
      }
      i++;
      return s;
    }
    const m = /^(-?[\d.]+|true|false|nil)/.exec(src.slice(i, i + 20));
    if (!m) throw new Error(`Lua illisible près de : ${src.slice(i, i + 40)}`);
    i += m[1].length;
    return m[1] === "true" ? true : m[1] === "false" ? false : m[1] === "nil" ? null : Number(m[1]);
  };
  const table = () => {
    i++;
    const o = {};
    let n = 1;
    ws();
    while (src[i] !== "}") {
      ws();
      if (src[i] === "[") {
        i++;
        const k = value();
        ws();
        i += 1; // ]
        ws();
        i += 1; // =
        o[k] = value();
      } else {
        const m = /^([A-Za-z_]\w*)\s*=/.exec(src.slice(i, i + 60));
        if (m) {
          i += m[0].length;
          o[m[1]] = value();
        } else o[n++] = value();
      }
      ws();
      if (src[i] === "," || src[i] === ";") i++;
      ws();
    }
    i++;
    return o;
  };
  i = src.indexOf("return") + 6;
  return value();
}

/** Texte du wiki (modèles {{...}}, gras, balises) vers du texte simple. */
export function cleanWiki(text) {
  if (typeof text !== "string") return "";
  let s = text;
  for (let n = 0; n < 12 && /\{\{[^{}]*\}\}/.test(s); n++) {
    s = s.replace(/\{\{([^{}]*)\}\}/g, (_, body) => {
      const parts = body.split("|").map((p) => p.trim());
      const name = parts[0].toLowerCase();
      const args = parts.slice(1).filter((a) => !/^[a-z]+=/i.test(a));
      if (name === "ap") return args.join("/");
      if (name === "as" || name === "tiptft") return args[args.length - 1] ?? "";
      if (name === "tftc" || name === "tfti" || name === "sbc") return args[0] ?? "";
      return args[args.length - 1] ?? "";
    });
  }
  return s
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/<[^>]+>/g, "")
    .replace(/'{2,}/g, "")
    .replace(/\[\[(?:File|Image):[^\]]*\]\]/gi, "")
    .replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
}

/** Champions et traits d'un set à partir des tables du wiki. */
export function buildSet(units, traits, set) {
  const key = String(set);
  const champions = [];
  for (const [name, variants] of Object.entries(units)) {
    const v = variants[key];
    if (!v || typeof v !== "object") continue;
    const list = (x) => (Array.isArray(x) ? x : x && typeof x === "object" ? Object.values(x) : x ? [x] : []);
    const desc = [v.passive, v.active].filter(Boolean).map(cleanWiki).filter(Boolean).join(" ");
    champions.push({
      name,
      cost: Number(v.tier) || 0,
      traits: [...list(v.origin), ...list(v.class)].map(String),
      ability: v.abilityname ? { name: String(v.abilityname), desc, variables: [] } : null,
      stats: {
        hp: v.hp,
        mana: v.mana,
        initialMana: v.startmana,
        armor: v.arm,
        magicResist: v.mr,
        damage: v.ad,
        attackSpeed: v.as,
        range: v.range,
      },
    });
  }
  const outTraits = [];
  for (const [name, byset] of Object.entries(traits)) {
    const t = byset[key];
    if (!t || typeof t !== "object") continue;
    const levels = {};
    for (const [n, txt] of Object.entries(t.levels ?? {})) levels[n] = cleanWiki(txt);
    outTraits.push({
      name,
      kind: t.type ? String(t.type) : "",
      desc: cleanWiki(t.synergy),
      tiers: Object.keys(levels).map(Number).sort((a, b) => a - b),
      levels,
    });
  }
  return { set, champions, traits: outTraits };
}
