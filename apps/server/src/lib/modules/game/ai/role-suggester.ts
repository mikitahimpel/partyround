import { Context, Effect, Layer, Schema } from "effect";
import { LanguageModel } from "@effect/ai";
import { AiGenerationError } from "../game-errors";

export class RoleSuggesterService extends Context.Tag("RoleSuggesterService")<
  RoleSuggesterService,
  {
    readonly suggest: (theme?: string) => Effect.Effect<string[], AiGenerationError>;
  }
>() {}

const MAX_RETRIES = 2;

const RoleSuggestionsSpec = Schema.Struct({
  suggestions: Schema.Array(Schema.String),
});

const buildPrompt = (theme?: string): string => {
  const parts = [
    "Generate a list of 5-10 character/role suggestions for a 'Who Am I?' guessing game.",
    theme
      ? `Theme: ${theme}`
      : "Use a mix of well-known historical figures, fictional characters, and pop culture icons.",
    "",
    "Requirements:",
    "- Each role should be a well-known character that players would enjoy guessing",
    "- Vary the difficulty (mix easy and harder ones)",
    '- Return ONLY a JSON object with a suggestions array, e.g. {"suggestions":["Albert Einstein","Sherlock Holmes"]}',
    "- No additional text outside the JSON object",
  ];
  return parts.join("\n");
};

const errorMessage = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);

const mapAttemptError = (attempt: number) => (error: unknown) =>
  new AiGenerationError({ message: errorMessage(error), attempt });

export const makeRoleSuggesterLayer = () =>
  Layer.effect(
    RoleSuggesterService,
    Effect.gen(function* () {
      const languageModel = yield* LanguageModel.LanguageModel;

      return {
        suggest: (theme?: string) => {
          const prompt = buildPrompt(theme);

          const attempt = (n: number): Effect.Effect<string[], AiGenerationError> =>
            Effect.gen(function* () {
              const response = yield* languageModel
                .generateObject({
                  prompt,
                  schema: RoleSuggestionsSpec,
                  objectName: "roleSuggestions",
                })
                .pipe(Effect.mapError(mapAttemptError(n)));
              if (response.value.suggestions.length === 0) {
                return yield* Effect.fail(
                  new AiGenerationError({
                    message: "Invalid suggestions array",
                    attempt: n,
                  }),
                );
              }
              return [...response.value.suggestions];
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
