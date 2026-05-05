import { Context, Effect, Layer, Schema } from "effect";
import { QuizGeneratedSpec, type QuizConfig } from "@partyround/schema";
import { AiGenerationError } from "../game-errors";
import { AiModelService } from "./model-client";

export type { AiModelConfig, AiProvider } from "./model-client";

export class QuizGeneratorService extends Context.Tag("QuizGeneratorService")<
  QuizGeneratorService,
  {
    readonly generate: (args: {
      config: QuizConfig;
      excludeHashes: ReadonlyArray<string>;
    }) => Effect.Effect<typeof QuizGeneratedSpec.Type, AiGenerationError>;
  }
>() {}

const MAX_RETRIES = 3;

const buildPrompt = (config: QuizConfig, excludeHashes: ReadonlyArray<string>): string => {
  const parts = [
    `Generate a quiz with ${config.questionCount} questions.`,
    `Primary theme: ${config.primaryTheme}`,
    config.secondaryTheme ? `Secondary theme: ${config.secondaryTheme}` : "",
    `Category: ${config.category}`,
    `Difficulty: ${config.difficulty}`,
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

const mapAttemptError = (attempt: number) => (error: unknown) =>
  new AiGenerationError({ message: String(error), attempt });

export const makeQuizGeneratorLayer = () =>
  Layer.effect(
    QuizGeneratorService,
    Effect.gen(function* () {
      const aiModel = yield* AiModelService;

      return {
        generate: ({ config: quizConfig, excludeHashes }) => {
          const prompt = buildPrompt(quizConfig, excludeHashes);

          const attempt = (
            n: number,
          ): Effect.Effect<typeof QuizGeneratedSpec.Type, AiGenerationError> =>
            Effect.gen(function* () {
              const text = yield* aiModel
                .generateText(prompt, { maxOutputTokens: 4096 })
                .pipe(Effect.mapError(mapAttemptError(n)));
              const raw = yield* Effect.try({
                try: () => {
                  const jsonMatch = text.match(/\{[\s\S]*\}/);
                  if (!jsonMatch) throw new Error("No JSON found in response");

                  return JSON.parse(jsonMatch[0]);
                },
                catch: mapAttemptError(n),
              });

              return yield* Schema.decode(QuizGeneratedSpec)(raw).pipe(
                Effect.mapError(
                  () =>
                    new AiGenerationError({
                      message: "AI response does not match quiz schema",
                      attempt: n,
                    }),
                ),
              );
            }).pipe(
              Effect.catchAll((error) => {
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
