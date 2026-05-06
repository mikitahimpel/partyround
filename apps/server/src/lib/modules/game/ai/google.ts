import { GoogleClient, GoogleLanguageModel } from "@effect/ai-google";
import { FetchHttpClient } from "@effect/platform";
import { Layer, Redacted } from "effect";

export const makeGoogleLanguageModelLayer = (apiKey: string, model: string) =>
  GoogleLanguageModel.layer({
    model,
    config: {
      generationConfig: {
        maxOutputTokens: 4096,
      },
      toolConfig: {},
    },
  }).pipe(
    Layer.provide(GoogleClient.layer({ apiKey: Redacted.make(apiKey) })),
    Layer.provide(FetchHttpClient.layer),
  );
