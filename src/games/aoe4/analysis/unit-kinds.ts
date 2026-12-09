/**
 * Villager keys (itemKey of a summary icon), shared by every rule of the analysis:
 * the common villager, the Jin mounted villager and the Order of the Dragon gilded villager.
 * Before 08/12 several files left the gilded villager out, so Order of the Dragon villagers
 * counted as army (first army at 0:30, unit-choice warnings) and never as villagers.
 */
export const VILLAGER_KEY = /^(mounted_|gilded_)?villager$/;
export const isVillagerKey = (key: string) => VILLAGER_KEY.test(key);
