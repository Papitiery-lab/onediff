/**
 * Rhythm badges for AoE IV (validated by Martin, 05/12/2026): when and how much a player plays,
 * read from the start times of recent games. They follow the player's habits, so they come and go.
 */

export type RhythmBadge = {
  key: string;
  name: string;
  rule: string;
  earned: boolean;
  detail: string;
  progress: number;
};

/** Hours and days are read in this time zone (the site's audience; per-player zones later). */
export const RHYTHM_TZ = "Europe/Paris";
const DAY = 86_400_000;

function clock(date: Date, timeZone: string): { hour: number; weekend: boolean } {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone, hour: "numeric", hourCycle: "h23", weekday: "short" }).formatToParts(date);
  const hour = Number(parts.find((p) => p.type === "hour")?.value ?? 0);
  const weekday = parts.find((p) => p.type === "weekday")?.value ?? "";
  return { hour, weekend: weekday === "Sat" || weekday === "Sun" };
}

/** Daddy hours: weekday evenings (20:00 to 01:59) or early weekend mornings (6:00 to 10:59). */
const isDaddyTime = (c: { hour: number; weekend: boolean }) =>
  c.weekend ? c.hour >= 6 && c.hour < 11 : c.hour >= 20 || c.hour < 2;
const isNight = (c: { hour: number }) => c.hour >= 0 && c.hour < 5;

const plural = (n: number, word: string) => `${n} ${word}${n > 1 ? "s" : ""}`;

/** Every rhythm badge from game start times (any order), as of `now`. */
export function rhythmBadges(startTimes: Date[], now: Date, timeZone = RHYTHM_TZ): RhythmBadge[] {
  const since = (days: number) => startTimes.filter((d) => d.getTime() > now.getTime() - days * DAY && d <= now);
  const week = since(7);
  const fortnight = since(14);
  const month = since(30).map((d) => clock(d, timeZone));
  const share = (test: (c: { hour: number; weekend: boolean }) => boolean) => month.filter(test).length;

  const MIN_MONTH = 10;
  const daddy = share(isDaddyTime);
  const night = share(isNight);
  const weekend = share((c) => c.weekend);
  const need = (ratio: number) => Math.ceil(ratio * Math.max(month.length, MIN_MONTH));

  return [
    {
      key: "no_life",
      name: "No Life",
      rule: "50 parties en 7 jours",
      earned: week.length >= 50,
      detail: `${plural(week.length, "partie")} ces 7 derniers jours`,
      progress: Math.min(1, week.length / 50),
    },
    {
      key: "casual",
      name: "Casual",
      rule: "Entre 1 et 10 parties en 14 jours, tranquille",
      earned: fortnight.length >= 1 && fortnight.length <= 10,
      detail: `${plural(fortnight.length, "partie")} ces 14 derniers jours`,
      progress: fortnight.length >= 1 && fortnight.length <= 10 ? 1 : 0,
    },
    {
      key: "daddy",
      name: "Daddy Player",
      rule: "70 % de tes parties du mois en soirée (20 h – 2 h) ou tôt le week-end (6 h – 11 h)",
      earned: month.length >= MIN_MONTH && daddy >= need(0.7),
      detail: `${daddy} de tes ${plural(month.length, "partie")} du mois`,
      progress: Math.min(1, daddy / need(0.7)),
    },
    {
      key: "night_owl",
      name: "Couche-tard",
      rule: "30 % de tes parties du mois entre minuit et 5 h",
      earned: month.length >= MIN_MONTH && night >= need(0.3),
      detail: `${night} de tes ${plural(month.length, "partie")} du mois`,
      progress: Math.min(1, night / need(0.3)),
    },
    {
      key: "weekend_warrior",
      name: "Weekend Warrior",
      rule: "60 % de tes parties du mois le samedi ou le dimanche",
      earned: month.length >= MIN_MONTH && weekend >= need(0.6),
      detail: `${weekend} de tes ${plural(month.length, "partie")} du mois`,
      progress: Math.min(1, weekend / need(0.6)),
    },
  ];
}
