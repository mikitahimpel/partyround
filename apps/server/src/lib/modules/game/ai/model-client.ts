import { Context, Effect, Layer } from "effect";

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

const DEFAULT_MODELS: Record<AiProvider, string> = {
  anthropic: "claude-sonnet-4-20250514",
  google: "gemini-2.0-flash",
};

export type AiModelOptions = {
  readonly maxOutputTokens: number;
};

export class AiModelService extends Context.Tag("AiModelService")<
  AiModelService,
  {
    readonly generateText: (
      prompt: string,
      options: AiModelOptions,
    ) => Effect.Effect<string, Error>;
  }
>() {}

const resolveModel = (config: AiModelConfig): string =>
  config.model ?? DEFAULT_MODELS[config.provider];

const toError = (error: unknown): Error =>
  error instanceof Error ? error : new Error(String(error));

const extractAnthropicText = (data: AnthropicResponse): string => {
  const text = data.content
    ?.map((part) => part.text)
    .filter((part): part is string => typeof part === "string")
    .join("\n")
    .trim();
  if (!text) throw new Error("Empty Anthropic response");
  return text;
};

const extractGoogleText = (data: GoogleResponse): string => {
  const text = data.candidates?.[0]?.content?.parts
    ?.map((part) => part.text)
    .filter((part): part is string => typeof part === "string")
    .join("\n")
    .trim();
  if (!text) throw new Error("Empty Google AI response");
  return text;
};

async function callAnthropic(
  apiKey: string,
  model: string,
  prompt: string,
  options: AiModelOptions,
): Promise<string> {
  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model,
      max_tokens: options.maxOutputTokens,
      messages: [{ role: "user", content: prompt }],
    }),
  });

  if (!response.ok) {
    throw new Error(`Anthropic API error: ${response.status} ${await response.text()}`);
  }

  return extractAnthropicText((await response.json()) as AnthropicResponse);
}

async function callGoogle(
  apiKey: string,
  model: string,
  prompt: string,
  options: AiModelOptions,
): Promise<string> {
  const url = new URL(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
  );
  url.searchParams.set("key", apiKey);

  const response = await fetch(url.toString(), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { maxOutputTokens: options.maxOutputTokens },
    }),
  });

  if (!response.ok) {
    throw new Error(`Google AI API error: ${response.status} ${await response.text()}`);
  }

  return extractGoogleText((await response.json()) as GoogleResponse);
}

export const makeAnthropicAiModelLayer = (apiKey: string, model = DEFAULT_MODELS.anthropic) =>
  Layer.succeed(AiModelService, {
    generateText: (prompt, options) =>
      Effect.tryPromise({
        try: () => callAnthropic(apiKey, model, prompt, options),
        catch: toError,
      }),
  });

export const makeGoogleAiModelLayer = (apiKey: string, model = DEFAULT_MODELS.google) =>
  Layer.succeed(AiModelService, {
    generateText: (prompt, options) =>
      Effect.tryPromise({
        try: () => callGoogle(apiKey, model, prompt, options),
        catch: toError,
      }),
  });

export const makeAiModelLayer = (config: AiModelConfig) =>
  config.provider === "google"
    ? makeGoogleAiModelLayer(config.apiKey, resolveModel(config))
    : makeAnthropicAiModelLayer(config.apiKey, resolveModel(config));
