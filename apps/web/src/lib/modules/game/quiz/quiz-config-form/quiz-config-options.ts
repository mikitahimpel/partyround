export const QUIZ_CATEGORIES = [
  "geography",
  "history",
  "science",
  "nature",
  "sports",
  "entertainment",
  "art",
  "literature",
  "music",
  "technology",
  "economy",
  "politics",
  "persons",
  "food",
  "languages",
  "general",
] as const;

export const QUIZ_DIFFICULTIES = ["easy", "medium", "hard", "mixed"] as const;

export type QuizCategory = (typeof QUIZ_CATEGORIES)[number];
export type QuizDifficulty = (typeof QUIZ_DIFFICULTIES)[number];

/** The server accepts 3–30 questions per quiz. */
export const MIN_QUESTIONS = 3;
export const MAX_QUESTIONS = 30;
