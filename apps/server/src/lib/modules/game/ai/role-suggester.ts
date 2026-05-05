import { Context, Effect, Layer } from "effect";
import { AiGenerationError } from "../game-errors";
import { AiModelService } from "./model-client";

export class RoleSuggesterService extends Context.Tag("RoleSuggesterService")<
  RoleSuggesterService,
  {
    readonly suggest: (theme?: string) => Effect.Effect<string[], AiGenerationError>;
  }
>() {}

const MAX_RETRIES = 2;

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
    '- Return ONLY a JSON array of strings, e.g. ["Albert Einstein", "Sherlock Holmes"]',
    "- No additional text outside the JSON array",
  ];
  return parts.join("\n");
};

const mapAttemptError = (attempt: number) => (error: unknown) =>
  new AiGenerationError({ message: String(error), attempt });

export const makeRoleSuggesterLayer = () =>
  Layer.effect(
    RoleSuggesterService,
    Effect.gen(function* () {
      const aiModel = yield* AiModelService;

      return {
        suggest: (theme?: string) => {
          const prompt = buildPrompt(theme);

          const attempt = (n: number): Effect.Effect<string[], AiGenerationError> =>
            Effect.gen(function* () {
              const text = yield* aiModel
                .generateText(prompt, { maxOutputTokens: 1024 })
                .pipe(Effect.mapError(mapAttemptError(n)));
              return yield* Effect.try({
                try: () => {
                  const jsonMatch = text.match(/\[[\s\S]*\]/);
                  if (!jsonMatch) throw new Error("No JSON array found in response");

                  const parsed = JSON.parse(jsonMatch[0]);
                  if (!Array.isArray(parsed) || parsed.length === 0) {
                    throw new Error("Invalid suggestions array");
                  }
                  return parsed.filter((s: unknown): s is string => typeof s === "string");
                },
                catch: mapAttemptError(n),
              });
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
