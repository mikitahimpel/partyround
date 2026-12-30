import type { QuizConfig, QuizTeamMode } from "@partyround/schema";
import type { QuizCategory, QuizDifficulty } from "./quiz-config-options";

/** What the host has filled in on the quiz setup form. */
export interface QuizSetupDraft {
  readonly primaryTheme: string;
  readonly category: QuizCategory;
  readonly difficulty: QuizDifficulty;
  readonly questionCount: number;
  readonly teamMode: QuizTeamMode;
}

/** The form as a quiz config: the theme trimmed, empty when the host hasn't typed one yet. */
export const quizConfigOf = (draft: QuizSetupDraft): QuizConfig => ({
  primaryTheme: draft.primaryTheme.trim(),
  category: draft.category,
  difficulty: draft.difficulty,
  teamMode: draft.teamMode,
  questionCount: draft.questionCount,
});

/**
 * The settings the AI chat may send. The API rejects a config without a theme, and the client
 * refuses to send such a request at all, so before a theme is typed the chat goes without one
 * and the host names the topic in the chat itself.
 */
export const chatConfigOf = (draft: QuizSetupDraft): QuizConfig | undefined => {
  const config = quizConfigOf(draft);
  return config.primaryTheme === "" ? undefined : config;
};
