// data.aoe4world.com uses short civilization codes; aoe4world's API uses slugs.

export const DATA_CIVS: Record<string, string> = {
  ab: "abbasid_dynasty",
  ay: "ayyubids",
  by: "byzantines",
  ch: "chinese",
  de: "delhi_sultanate",
  en: "english",
  fr: "french",
  gol: "golden_horde",
  hl: "house_of_lancaster",
  hr: "holy_roman_empire",
  ja: "japanese",
  je: "jeanne_darc",
  jin: "jin_dynasty",
  kt: "knights_templar",
  ma: "malians",
  mac: "macedonian_dynasty",
  mo: "mongols",
  od: "order_of_the_dragon",
  ot: "ottomans",
  ru: "rus",
  sco: "scots",
  sen: "sengoku_daimyo",
  tug: "tughlaq_dynasty",
  vik: "vikings",
  zx: "zhu_xis_legacy",
};

export const dataCivFromSlug = (slug: string) => Object.keys(DATA_CIVS).find((k) => DATA_CIVS[k] === slug);
