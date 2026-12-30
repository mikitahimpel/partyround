import type { QuizDifficulty } from "@partyround/schema";
import type { PackQuestion } from "../content";

const PRICE_STEP = 100;

/** A single-choice question of a built-in pack, its theme and price set for a topic grid. */
export const choice = (
  id: string,
  category: string,
  points: number,
  difficulty: QuizDifficulty,
  question: string,
  answer: string,
  wrong: ReadonlyArray<string>,
): PackQuestion => {
  // The right answer moves with the price, so a built-in pack never keeps it under one letter.
  const labels = [answer, ...wrong];
  const shift = (points / PRICE_STEP) % labels.length;
  const rotated = [...labels.slice(shift), ...labels.slice(0, shift)];
  const options = rotated.map((label, index) => ({ id: `${id}-${index + 1}`, label }));
  const answerIndex = (labels.length - shift) % labels.length;
  return {
    id,
    question,
    controlType: "single-select",
    options,
    correctAnswers: [`${id}-${answerIndex + 1}`],
    difficulty,
    category,
    points,
  };
};
