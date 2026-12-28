import type { BadgeVariant } from "@partyround/ui/badge";
import * as m from "$lib/paraglide/messages";

const DIFFICULTY_LABELS: Record<string, () => string> = {
  easy: m.game_quiz_difficulty_easy,
  medium: m.game_quiz_difficulty_medium,
  hard: m.game_quiz_difficulty_hard,
  mixed: m.game_quiz_difficulty_mixed,
};

const DIFFICULTY_VARIANTS: Record<string, BadgeVariant> = {
  easy: "success",
  medium: "warning",
  hard: "danger",
};

/** The localized name of a difficulty; an unknown value from the model is shown as it is. */
export function difficultyLabel(difficulty: string): string {
  return DIFFICULTY_LABELS[difficulty]?.() ?? difficulty;
}

export function difficultyVariant(difficulty: string): BadgeVariant {
  return DIFFICULTY_VARIANTS[difficulty] ?? "neutral";
}
