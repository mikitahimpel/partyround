import { Layer, Option } from "effect";
import {
  AiGatewayLive,
  AiGatewayUnavailable,
  type AiModelConfig,
  CoverImageService,
  PackInterviewService,
  QuizChatService,
  QuizGeneratorService,
  RoleSuggesterService,
  SignalDeckGeneratorService,
} from "@partyround/server-ai";
import { makeAiModelLayer } from "../platform/ai/model-layer";
import { AiConfig } from "./config";

const configuredGateway = (model: AiModelConfig) =>
  AiGatewayLive.pipe(
    Layer.provide(
      Layer.mergeAll(
        RoleSuggesterService.layer,
        QuizGeneratorService.layer,
        QuizChatService.layer,
        SignalDeckGeneratorService.layer,
        PackInterviewService.layer,
      ).pipe(Layer.provide(makeAiModelLayer(model))),
    ),
    Layer.provide(CoverImageService.layer),
  );

/** The AI operations when a model is configured, none otherwise. */
export const AiGatewayFromConfig = Layer.unwrap(
  AiConfig.useSync((config) =>
    Option.match(config.model, {
      onNone: () => AiGatewayUnavailable,
      onSome: configuredGateway,
    }),
  ),
);
