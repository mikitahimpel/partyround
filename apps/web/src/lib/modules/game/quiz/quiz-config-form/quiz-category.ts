import * as m from "$lib/paraglide/messages";
import type { QuizCategory } from "./quiz-config-options";

const CATEGORY_LABELS: Record<QuizCategory, () => string> = {
  geography: m.game_quiz_category_geography,
  history: m.game_quiz_category_history,
  science: m.game_quiz_category_science,
  nature: m.game_quiz_category_nature,
  sports: m.game_quiz_category_sports,
  entertainment: m.game_quiz_category_entertainment,
  art: m.game_quiz_category_art,
  literature: m.game_quiz_category_literature,
  music: m.game_quiz_category_music,
  technology: m.game_quiz_category_technology,
  economy: m.game_quiz_category_economy,
  politics: m.game_quiz_category_politics,
  persons: m.game_quiz_category_persons,
  food: m.game_quiz_category_food,
  languages: m.game_quiz_category_languages,
  general: m.game_quiz_category_general,
};

export const categoryLabel = (category: QuizCategory): string => CATEGORY_LABELS[category]();
