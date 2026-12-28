import { OpenAiClient, OpenAiLanguageModel } from "@effect/ai-openai-compat";
import { Layer, Redacted } from "effect";
import { FetchHttpClient } from "effect/http";

// Effect 4 has no Google provider package; Gemini serves the OpenAI chat-completions API here.
const GEMINI_OPENAI_COMPATIBLE_URL = "https://generativelanguage.googleapis.com/v1beta/openai";
const MAX_OUTPUT_TOKENS = 4096;

export const makeGoogleLanguageModelLayer = (apiKey: string, model: string) =>
  OpenAiLanguageModel.layer({
    model,
    config: {
      max_output_tokens: MAX_OUTPUT_TOKENS,
      strictJsonSchema: false,
    },
  }).pipe(
    Layer.provide(
      OpenAiClient.layer({
        apiKey: Redacted.make(apiKey),
        apiUrl: GEMINI_OPENAI_COMPATIBLE_URL,
      }),
    ),
    Layer.provide(FetchHttpClient.layer),
  );
