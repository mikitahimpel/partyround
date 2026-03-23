import { Context, Effect, Layer } from "effect";
import { AiGenerationError } from "../game-errors";

type AnthropicResponse = {
  content?: ReadonlyArray<{ text?: string }>;
};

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

export const makeRoleSuggesterLayer = (apiKey: string) =>
  Layer.succeed(RoleSuggesterService, {
    suggest: (theme?: string) => {
      const prompt = buildPrompt(theme);

      const attempt = (n: number): Effect.Effect<string[], AiGenerationError> =>
        Effect.tryPromise({
          try: async () => {
            const response = await fetch("https://api.anthropic.com/v1/messages", {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                "x-api-key": apiKey,
                "anthropic-version": "2023-06-01",
              },
              body: JSON.stringify({
                model: "claude-sonnet-4-20250514",
                max_tokens: 1024,
                messages: [{ role: "user", content: prompt }],
              }),
            });

            if (!response.ok) {
              throw new Error(`API error: ${response.status} ${await response.text()}`);
            }

            const data = (await response.json()) as AnthropicResponse;
            const text = data.content?.[0]?.text;
            if (!text) throw new Error("Empty AI response");

            const jsonMatch = text.match(/\[[\s\S]*\]/);
            if (!jsonMatch) throw new Error("No JSON array found in response");

            const parsed = JSON.parse(jsonMatch[0]);
            if (!Array.isArray(parsed) || parsed.length === 0) {
              throw new Error("Invalid suggestions array");
            }
            return parsed.filter((s: unknown): s is string => typeof s === "string");
          },
          catch: (e) => new AiGenerationError({ message: String(e), attempt: n }),
        }).pipe(
          Effect.catchAll((error) => {
            if (n >= MAX_RETRIES) return Effect.fail(error);
            return attempt(n + 1);
          }),
        );

      return attempt(1);
    },
  });
