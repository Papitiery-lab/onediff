import type { Video } from "./feed";

/**
 * Words that name a civilization in a video title or description, French and English, singular and
 * plural. Keys are aoe4world slugs. Short or ambiguous words ("rus", "chinese") need a whole-word match.
 */
const WORDS: Record<string, string[]> = {
  abbasid_dynasty: ["abbasid", "abbasides?", "abbassides?"],
  ayyubids: ["ayyubids?", "ayyoubides?"],
  byzantines: ["byzantines?", "byzantins?"],
  chinese: ["chinese", "chinois(?:es?)?"],
  delhi_sultanate: ["delhi", "sultanat de delhi"],
  english: ["english", "anglais(?:es?)?"],
  french: ["french", "fran[cç]ais(?:es?)?"],
  golden_horde: ["golden horde", "horde d.or"],
  holy_roman_empire: ["holy roman empire", "hre", "saint[- ]empire"],
  house_of_lancaster: ["lancaster", "lancastre"],
  japanese: ["japanese", "japonais(?:es?)?"],
  jin_dynasty: ["jin dynasty", "dynastie jin"],
  jeanne_darc: ["jeanne d.arc", "joan of arc"],
  knights_templar: ["templars?", "templiers?", "knights templar"],
  macedonian_dynasty: ["macedonian", "mac[eé]donien(?:s|ne|nes)?", "mac[eé]donian dynasty"],
  malians: ["malians?", "maliens?"],
  mongols: ["mongols?"],
  order_of_the_dragon: ["order of the dragon", "ordre du dragon", "ootd"],
  ottomans: ["ottomans?"],
  rus: ["rus"],
  scots: ["scots?", "[eé]cossais(?:es?)?"],
  sengoku_daimyo: ["sengoku", "daimyos?"],
  tughlaq_dynasty: ["tughlaq"],
  vikings: ["vikings?"],
  zhu_xis_legacy: ["zhu xi"],
};

const PATTERNS: Record<string, RegExp> = Object.fromEntries(
  Object.entries(WORDS).map(([id, words]) => [id, new RegExp(`(?<![\\p{L}\\p{N}])(?:${words.join("|")})(?![\\p{L}\\p{N}])`, "iu")]),
);

/** Does the video's title or description name this civilization? */
export function videoMentionsCiv(video: Pick<Video, "title" | "description">, civ: string): boolean {
  const re = PATTERNS[civ];
  if (!re) return false;
  return re.test(video.title) || (video.description != null && re.test(video.description));
}

const TIER_LIST = /(?<![\p{L}\p{N}])tier[\s-]?lists?(?![\p{L}\p{N}])/iu;
/** Is this video a tier list (in its title or the start of its description)? */
export const isTierListVideo = (video: Pick<Video, "title" | "description">): boolean => TIER_LIST.test(video.title) || (video.description != null && TIER_LIST.test(video.description));
