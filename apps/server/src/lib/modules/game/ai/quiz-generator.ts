import { Context, Effect, Layer } from "effect";
import { LanguageModel } from "effect/ai";
import { QuizGeneratedSpec, type QuizConfig } from "@partyround/schema";
import { AiGenerationError } from "../game-errors";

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

export class QuizGeneratorService extends Context.Service<
  QuizGeneratorService,
  {
    readonly generate: (args: {
      config: QuizConfig;
      excludeHashes: ReadonlyArray<string>;
      locale?: string;
    }) => Effect.Effect<typeof QuizGeneratedSpec.Type, AiGenerationError>;
  }
>()("QuizGeneratorService") {}

const MAX_RETRIES = 3;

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

const hashQuestion = (q: string): string => {
  let hash = 0;
  for (let i = 0; i < q.length; i++) {
    const char = q.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash = hash & hash;
  }
  return Math.abs(hash).toString(36);
};

const errorMessage = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);

const mapAttemptError = (attempt: number) => (error: unknown) =>
  new AiGenerationError({ message: errorMessage(error), attempt });

export const makeQuizGeneratorLayer = () =>
  Layer.effect(
    QuizGeneratorService,
    Effect.gen(function* () {
      const languageModel = yield* LanguageModel.LanguageModel;

      return {
        generate: ({ config: quizConfig, excludeHashes, locale }) => {
          const prompt = buildPrompt(quizConfig, excludeHashes, locale);

          const attempt = (
            n: number,
          ): Effect.Effect<typeof QuizGeneratedSpec.Type, AiGenerationError> =>
            Effect.gen(function* () {
              const response = yield* languageModel
                .generateObject({
                  prompt,
                  schema: QuizGeneratedSpec,
                  objectName: "quiz",
                })
                .pipe(Effect.mapError(mapAttemptError(n)));
              return response.value;
            }).pipe(
              Effect.catch((error) => {
                if (n >= MAX_RETRIES) return Effect.fail(error);
                return attempt(n + 1);
              }),
            );

          return attempt(1);
        },
      };
    }),
  );

export { hashQuestion };
