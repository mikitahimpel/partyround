import { Context, Effect, Layer, Schema } from "effect";
import { LanguageModel } from "effect/ai";
import { AiGenerationError } from "@partyround/server-ai-contract";
import { toAttemptError, withAttempts } from "./generation-attempts";

const MAX_ATTEMPTS = 2;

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

const requestSuggestions = (
  languageModel: LanguageModel.LanguageModel,
  prompt: string,
  attempt: number,
) =>
  Effect.gen(function* () {
    const response = yield* languageModel
      .generateObject({ prompt, schema: RoleSuggestionsSpec, objectName: "roleSuggestions" })
      .pipe(Effect.mapError(toAttemptError(attempt)));
    if (response.value.suggestions.length === 0) {
      return yield* new AiGenerationError({ message: "Invalid suggestions array", attempt });
    }
    return [...response.value.suggestions];
  });

export class RoleSuggesterService extends Context.Service<RoleSuggesterService>()(
  "RoleSuggesterService",
  {
    make: Effect.gen(function* () {
      const languageModel = yield* LanguageModel.LanguageModel;

      const suggest = Effect.fn("RoleSuggesterService.suggest")(function* (theme?: string) {
        const prompt = buildPrompt(theme);
        return yield* withAttempts(MAX_ATTEMPTS, (attempt) =>
          requestSuggestions(languageModel, prompt, attempt),
        );
      });

      return { suggest };
    }),
  },
) {
  static readonly layer = Layer.effect(RoleSuggesterService, RoleSuggesterService.make);
}
