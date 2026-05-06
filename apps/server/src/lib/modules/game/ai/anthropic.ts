import { AnthropicClient, AnthropicLanguageModel } from "@effect/ai-anthropic";
import { FetchHttpClient } from "@effect/platform";
import { Layer, Redacted } from "effect";

export const makeAnthropicLanguageModelLayer = (apiKey: string, model: string) =>
  AnthropicLanguageModel.layer({
    model,
    config: {
      max_tokens: 4096,
    },
  }).pipe(
    Layer.provide(AnthropicClient.layer({ apiKey: Redacted.make(apiKey) })),
    Layer.provide(FetchHttpClient.layer),
  );
