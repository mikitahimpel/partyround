import { AnthropicClient, AnthropicLanguageModel } from "@effect/ai-anthropic";
import { Layer, Redacted } from "effect";
import { FetchHttpClient } from "effect/http";

// Claude Haiku 5.5 thinks before it answers, and the thinking counts toward this cap: a quiz of
// many questions needs room for both. It stays non-streaming, so not far above 16k.
const MAX_OUTPUT_TOKENS = 16_000;

export const makeAnthropicLanguageModelLayer = (apiKey: string, model: string) =>
  AnthropicLanguageModel.layer({
    model,
    config: {
      max_tokens: MAX_OUTPUT_TOKENS,
    },
  }).pipe(
    Layer.provide(AnthropicClient.layer({ apiKey: Redacted.make(apiKey) })),
    Layer.provide(FetchHttpClient.layer),
  );
