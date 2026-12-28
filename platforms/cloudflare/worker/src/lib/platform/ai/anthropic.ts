import { AnthropicClient, AnthropicLanguageModel } from "@effect/ai-anthropic";
import { Layer, Redacted } from "effect";
import { FetchHttpClient } from "effect/http";

const MAX_OUTPUT_TOKENS = 4096;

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
