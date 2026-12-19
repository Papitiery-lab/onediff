import type { Fight } from "./matchup";

/**
 * The end-of-game strip (Martin, 18/12, idea from Age Up Coach): the whole game on one line, above the tabs.
 * Ages reached, the average bank (weighted by age, bank.ts), the fights won and lost, and the villagers lost
 * before 30:00 (after that they are often sacrificed on purpose). Pure: built from what the page computes.
 */
export type StripTone = "good" | "even" | "bad";
export type EndStrip = {
  ages: { age: "II" | "III" | "IV"; at: number | null }[];
  bank: { value: number; tone: StripTone } | null;
  fights: { won: number; lost: number; even: number; tone: StripTone } | null;
  villagersLost: { mine: number; theirs: number; tone: StripTone } | null;
};

/** The site mark for the bank (aoe4.ts THRESHOLDS.bankHigh). */
export const BANK_HIGH = 1000;
/** Villagers sacrificed late in the game don't count (Martin, coaching rules). */
const LATE = 30 * 60;

/** A fight's losses: a building counts as two units, a villager as one. */
const losses = (s: Fight["mine"]) => s.villagers + s.units + 2 * s.buildings;

export function fightOutcome(f: Fight): "won" | "lost" | "even" {
  const mine = losses(f.mine);
  const theirs = losses(f.theirs);
  if (theirs > mine * 1.2) return "won";
  if (mine > theirs * 1.2) return "lost";
  return "even";
}

const sideTone = (good: number, bad: number): StripTone => (good > bad ? "good" : bad > good ? "bad" : "even");

export function endStrip(input: {
  ages: { feudalAt: number | null; castleAt: number | null; imperialAt: number | null };
  averageBank: number | null;
  fights: Fight[] | null;
  villagerDeaths: { mine: number[]; theirs: number[] } | null;
}): EndStrip {
  const { ages, averageBank, fights, villagerDeaths } = input;
  const out: EndStrip = {
    ages: [
      { age: "II", at: ages.feudalAt },
      { age: "III", at: ages.castleAt },
      { age: "IV", at: ages.imperialAt },
    ],
    bank: null,
    fights: null,
    villagersLost: null,
  };
  if (averageBank !== null) {
    const value = Math.round(averageBank);
    out.bank = { value, tone: value > BANK_HIGH ? "bad" : value <= BANK_HIGH / 2 ? "good" : "even" };
  }
  if (fights && fights.length) {
    const won = fights.filter((f) => fightOutcome(f) === "won").length;
    const lost = fights.filter((f) => fightOutcome(f) === "lost").length;
    out.fights = { won, lost, even: fights.length - won - lost, tone: sideTone(won, lost) };
  }
  if (villagerDeaths) {
    const mine = villagerDeaths.mine.filter((t) => t < LATE).length;
    const theirs = villagerDeaths.theirs.filter((t) => t < LATE).length;
    out.villagersLost = { mine, theirs, tone: sideTone(theirs, mine) };
  }
  return out;
}
