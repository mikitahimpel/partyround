import { Context, Effect, Layer, Schema } from "effect";
import { QuizGeneratedSpec, type QuizConfig } from "@party-games/schema";
import { AiGenerationError } from "../game-errors";

export type AiProvider = "anthropic" | "google";

export type AiModelConfig = {
  readonly provider: AiProvider;
  readonly apiKey: string;
  readonly model?: string;
};

type AnthropicResponse = {
  content?: ReadonlyArray<{ text?: string }>;
};

type GoogleResponse = {
  candidates?: ReadonlyArray<{
    content?: { parts?: ReadonlyArray<{ text?: string }> };
  }>;
};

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

async function callAnthropic(apiKey: string, model: string, prompt: string): Promise<string> {
  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model,
      max_tokens: 4096,
      messages: [{ role: "user", content: prompt }],
    }),
  });

  if (!response.ok) {
    throw new Error(`Anthropic API error: ${response.status} ${await response.text()}`);
  }

  const data = (await response.json()) as AnthropicResponse;
  const text = data.content?.[0]?.text;
  if (!text) throw new Error("Empty Anthropic response");
  return text;
}

async function callGoogle(apiKey: string, model: string, prompt: string): Promise<string> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { maxOutputTokens: 4096 },
    }),
  });

  if (!response.ok) {
    throw new Error(`Google AI API error: ${response.status} ${await response.text()}`);
  }

  const data = (await response.json()) as GoogleResponse;
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new Error("Empty Google AI response");
  return text;
}

const DEFAULT_MODELS: Record<AiProvider, string> = {
  anthropic: "claude-sonnet-4-20250514",
  google: "gemini-2.0-flash",
};

export const makeQuizGeneratorLayer = (apiKeyOrConfig: string | AiModelConfig) => {
  const config: AiModelConfig =
    typeof apiKeyOrConfig === "string"
      ? { provider: "anthropic", apiKey: apiKeyOrConfig }
      : apiKeyOrConfig;

  const model = config.model ?? DEFAULT_MODELS[config.provider];

  return Layer.succeed(QuizGeneratorService, {
    generate: ({ config: quizConfig, excludeHashes }) => {
      const prompt = buildPrompt(quizConfig, excludeHashes);

      const attempt = (
        n: number,
      ): Effect.Effect<typeof QuizGeneratedSpec.Type, AiGenerationError> =>
        Effect.tryPromise({
          try: async () => {
            const text =
              config.provider === "google"
                ? await callGoogle(config.apiKey, model, prompt)
                : await callAnthropic(config.apiKey, model, prompt);

            const jsonMatch = text.match(/\{[\s\S]*\}/);
            if (!jsonMatch) throw new Error("No JSON found in response");

            return JSON.parse(jsonMatch[0]);
          },
          catch: (e) => new AiGenerationError({ message: String(e), attempt: n }),
        }).pipe(
          Effect.flatMap((raw) =>
            Schema.decode(QuizGeneratedSpec)(raw).pipe(
              Effect.mapError(
                () =>
                  new AiGenerationError({
                    message: "AI response does not match quiz schema",
                    attempt: n,
                  }),
              ),
            ),
          ),
          Effect.catchAll((error) => {
            if (n >= MAX_RETRIES) return Effect.fail(error);
            return attempt(n + 1);
          }),
        );

      return attempt(1);
    },
  });
};

export { hashQuestion };
