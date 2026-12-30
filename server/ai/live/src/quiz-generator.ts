import { Context, Effect, Layer } from "effect";
import { LanguageModel } from "effect/ai";
import { QuizGeneratedSpec, type QuizConfig, type QuizQuestion } from "@partyround/schema";
import { toAttemptError, withAttempts } from "./generation-attempts";
import { questionProblems } from "./pack-interview/question-checks";

export type { AiModelConfig, AiProvider } from "./model";

export type QuizLocale = "en" | "ru";

const LOCALE_LANGUAGE_NAMES: Record<QuizLocale, string> = {
  en: "English",
  ru: "Russian",
};

const resolveLanguageName = (locale: string | undefined): string => {
  if (locale && locale in LOCALE_LANGUAGE_NAMES) {
    return LOCALE_LANGUAGE_NAMES[locale as QuizLocale];
  }
  return LOCALE_LANGUAGE_NAMES.en;
};

const MAX_ATTEMPTS = 3;

const buildPrompt = (
  config: QuizConfig,
  excludeHashes: ReadonlyArray<string>,
  locale: string | undefined,
): string => {
  const languageName = resolveLanguageName(locale);
  const parts = [
    `Generate a quiz with ${config.questionCount} questions.`,
    `Primary theme: ${config.primaryTheme}`,
    config.secondaryTheme ? `Secondary theme: ${config.secondaryTheme}` : "",
    `Category: ${config.category}`,
    `Difficulty: ${config.difficulty}`,
    "",
    `Generate the questions in ${languageName}. All text — question, options, correct answers, and explanations — must be in ${languageName}.`,
    "",
    "Each question must have:",
    "- A unique id (UUID format)",
    "- A question string",
    '- A controlType: "single-select", "multi-select", or "text-input"',
    "- For select types: an options array with {id, label} objects",
    "- A correctAnswers array of option ids (or text for text-input)",
    "- A difficulty level",
    "- An optional explanation",
    "- Points value (easy=5, medium=10, hard=15)",
    "",
    "Mix control types across questions. Use text-input sparingly (1-2 per quiz).",
    "Reread every question as a player would: one grammatical sentence that asks exactly what",
    "its answer answers, and never contains its answer.",
    "For multi-select, ensure 2+ correct answers exist.",
    "",
    "Also generate a coverImagePrompt describing a visually appealing image for this quiz theme.",
    "",
    "Return valid JSON matching this exact schema:",
    JSON.stringify(
      {
        questions: [
          {
            id: "uuid",
            question: "string",
            controlType: "single-select | multi-select | text-input",
            options: [{ id: "uuid", label: "string" }],
            correctAnswers: ["option-id or text"],
            difficulty: "easy | medium | hard",
            explanation: "optional string",
            points: 10,
          },
        ],
        coverImagePrompt: "string",
      },
      null,
      2,
    ),
  ];

  if (excludeHashes.length > 0) {
    parts.push(
      "",
      `Avoid generating questions similar to these hashes: ${excludeHashes.slice(0, 50).join(", ")}`,
    );
  }

  return parts.filter(Boolean).join("\n");
};

// The labels of the right options, or the typed answers of a text question.
const answerLabels = (question: QuizQuestion) =>
  question.controlType === "text-input"
    ? question.correctAnswers
    : question.options
        .filter((option) => question.correctAnswers.includes(option.id))
        .map((option) => option.label);

// A question a reader would find broken is left out; the author adds another in the editor.
const readableQuestions = (questions: ReadonlyArray<QuizQuestion>) =>
  questions.filter(
    (question) =>
      questionProblems({
        question: question.question,
        answers: answerLabels(question),
        options: question.options.map((option) => option.label),
      }).length === 0,
  );

const hashQuestion = (q: string): string => {
  let hash = 0;
  for (let i = 0; i < q.length; i++) {
    const char = q.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash = hash & hash;
  }
  return Math.abs(hash).toString(36);
};

export type QuizGenerationRequest = {
  readonly config: QuizConfig;
  readonly excludeHashes: ReadonlyArray<string>;
  readonly locale?: string;
};

export class QuizGeneratorService extends Context.Service<QuizGeneratorService>()(
  "QuizGeneratorService",
  {
    make: Effect.gen(function* () {
      const languageModel = yield* LanguageModel.LanguageModel;

      const generate = Effect.fn("QuizGeneratorService.generate")(function* (
        request: QuizGenerationRequest,
      ) {
        const prompt = buildPrompt(request.config, request.excludeHashes, request.locale);
        const response = yield* withAttempts(MAX_ATTEMPTS, (attempt) =>
          languageModel
            .generateObject({ prompt, schema: QuizGeneratedSpec, objectName: "quiz" })
            .pipe(Effect.mapError(toAttemptError(attempt))),
        );
        return { ...response.value, questions: readableQuestions(response.value.questions) };
      });

      return { generate };
    }),
  },
) {
  static readonly layer = Layer.effect(QuizGeneratorService, QuizGeneratorService.make);
}

export { hashQuestion };
