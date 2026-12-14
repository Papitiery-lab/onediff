/**
 * Villager keys (itemKey of a summary icon), shared by every rule of the analysis:
 * the common villager, the Jin mounted villager and the Order of the Dragon gilded villager.
 * Before 08/12 several files left the gilded villager out, so Order of the Dragon villagers
 * counted as army (first army at 0:30, unit-choice warnings) and never as villagers.
 */
export const VILLAGER_KEY = /^(mounted_|gilded_)?villager$/;
export const isVillagerKey = (key: string) => VILLAGER_KEY.test(key);
/**
 * Villager deaths after this time are not counted as losses (Martin, 14/12): past ~30 minutes,
 * players delete villagers on purpose to free population for the army (beyond ~120 villagers).
 */
export const VILLAGER_LOSS_CUTOFF = 30 * 60;
/** A villager death that counts as a loss: in the game, and before VILLAGER_LOSS_CUTOFF. */
export const countsAsVillagerLoss = (t: number) => t > 0 && t <= VILLAGER_LOSS_CUTOFF;

/**
 * Mounted fighting units (keys of a summary icon). Scouts and mounted villagers are not army,
 * and elephants are left out: the "Cav enjoyer" title is about horse and camel cavalry.
 */
export const CAVALRY_KEY = /^(horseman|knight|royal_knight|lancer|keshik|mangudai|horse_archer|camel_(archer|lancer|rider)|cataphract|sofa|sipahi|akinji|hobelar|border_reiver|demilancer|genitour|chevalier_confrere|desert_raider|ghazi_raider|yuan_raider|riddari|hippodrome_(horseman|riddari)|jylland_knight|szlachta_cavalry|jeanne.*(knight|rider|mounted_archer)|batu_khan|torguud|uma_bannerman|onna_musha|daimyo|teutonic_knight|hospitaller_knight.*|black_rider|black_knight_rider|kipchak_archer|atabeg|khaganate_(knight|horse_archer|mangudai)|(gilded_)?(knight|horseman)|mounted_samurai(_levy)?|yari_cavalry(_levy)?)$/;
export const isCavalryKey = (key: string) => CAVALRY_KEY.test(key);
