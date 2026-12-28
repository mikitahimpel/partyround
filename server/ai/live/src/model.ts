import type { Response } from "effect/ai";

export type AiProvider = "anthropic" | "google";

export type AiModelConfig = {
  readonly provider: AiProvider;
  readonly apiKey: string;
  readonly model?: string;
};

export const DEFAULT_AI_MODELS: Record<AiProvider, string> = {
  anthropic: "claude-sonnet-4-20250514",
  google: "gemini-2.5-flash",
};

export const resolveAiModel = (config: AiModelConfig): string =>
  config.model ?? DEFAULT_AI_MODELS[config.provider];

export const textResponseParts = (text: string): Array<Response.PartEncoded> => [
  { type: "text", text },
  {
    type: "finish",
    reason: "stop",
    usage: {
      inputTokens: {
        uncached: undefined,
        total: undefined,
        cacheRead: undefined,
        cacheWrite: undefined,
      },
      outputTokens: { total: undefined, text: undefined, reasoning: undefined },
    },
  },
];
