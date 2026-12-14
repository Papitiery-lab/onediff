/**
 * Villager keys (itemKey of a summary icon), shared by every rule of the analysis:
 * the common villager, the Jin mounted villager and the Order of the Dragon gilded villager.
 * Before 08/12 several files left the gilded villager out, so Order of the Dragon villagers
 * counted as army (first army at 0:30, unit-choice warnings) and never as villagers.
 */
export const VILLAGER_KEY = /^(mounted_|gilded_)?villager$/;
export const isVillagerKey = (key: string) => VILLAGER_KEY.test(key);


/**
 * Mounted fighting units (keys of a summary icon). Scouts and mounted villagers are not army,
 * and elephants are left out: the "Cav enjoyer" title is about horse and camel cavalry.
 */
export const CAVALRY_KEY = /^(horseman|knight|royal_knight|lancer|keshik|mangudai|horse_archer|camel_(archer|lancer|rider)|(palatine_)?cataphracts?|sofa|sipahi|akinji|hobelar|border_reiver|demilancer|genitour|chevalier_confrere|desert_raider|ghazi_raider|yuan_raider|riddari|hippodrome_(horseman|riddari)|jylland_knight|szlachta_cavalry|jeanne.*(knight|rider|mounted_archer)|batu_khan|torguud|uma_bannerman|onna_musha|daimyo|teutonic_knight|hospitaller_knight.*|black_rider|black_knight_rider|kipchak(_archer)?|iron_pagoda|khan|atabeg|khaganate_(knight|horse_archer|mangudai)|(gilded_)?(knight|horseman)|mounted_samurai(_levy)?|yari(_cavalry)?(_levy)?)$/;
/**
 * A summary key without its age or batch suffix: newer civilizations name their units
 * "yari_age2", "riddari_age3", "palatine_cataphracts_bulk_train" (itemKey keeps those).
 */
export const baseUnitKey = (key: string) => key.replace(/_age\d$/, "").replace(/_bulk_train$/, "");
export const isCavalryKey = (key: string) => CAVALRY_KEY.test(baseUnitKey(key));
