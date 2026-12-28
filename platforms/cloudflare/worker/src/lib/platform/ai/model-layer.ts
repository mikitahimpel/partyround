import { makeAnthropicLanguageModelLayer } from "./anthropic";
import { makeGoogleLanguageModelLayer } from "./google";
import { type AiModelConfig, resolveAiModel } from "@partyround/server-ai";

export const makeAiModelLayer = (config: AiModelConfig) =>
  config.provider === "google"
    ? makeGoogleLanguageModelLayer(config.apiKey, resolveAiModel(config))
    : makeAnthropicLanguageModelLayer(config.apiKey, resolveAiModel(config));
