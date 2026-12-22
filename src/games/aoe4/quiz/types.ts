// Types of the AoE IV quiz. Light module: safe to import from client components.

export type QuizCosts = { food: number; wood: number; gold: number; stone: number; oliveoil: number; time: number };
export type QuizUnit = {
  baseId: string;
  /** French name (the game's own). */
  name: string;
  nameEn: string;
  age: number;
  civs: string[];
  hp: number;
  armor: { melee: number; ranged: number };
  weapons: { type: "melee" | "ranged"; damage: number; range: number; mods: { classes: string[][]; value: number }[] }[];
  costs: QuizCosts;
  icon: string;
};
export type QuizItem = {
  kind: "building" | "tech";
  baseId: string;
  name: string;
  nameEn: string;
  age: number;
  civs: string[];
  costs: QuizCosts;
  hp?: number;
  /** Age reached with it (landmarks, Ayyubid wings…). */
  ageUp?: number;
  landmark: boolean;
  icon: string;
};
export type QuizFacts = { units: QuizUnit[]; items: QuizItem[] };

/** 1 easy, 2 medium, 3 expert ("incollable"). */
export type QuizLevel = 1 | 2 | 3;

export type QuizQuestion = {
  /** Stable from one day to the next while the data does not change. */
  id: string;
  level: QuizLevel;
  /** Civilizations the question is about (data codes); every civ that has the unit when it does not depend on one. */
  civs: string[];
  question: string;
  answers: string[];
  correct: number;
  /** One line with the whole card of the unit or building, shown after the answer. */
  explain: string;
  icon?: string;
};

/** A question as sent for the daily quiz: the right answer stays on the server until it is given. */
export type QuizCard = Omit<QuizQuestion, "correct" | "explain">;
