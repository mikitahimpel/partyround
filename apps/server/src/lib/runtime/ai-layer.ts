import { Layer, Option } from "effect";
import {
  AiGateway,
  type AiModelConfig,
  CoverImageService,
  makeAiModelLayer,
  QuizChatService,
  QuizGeneratorService,
  RoleSuggesterService,
  SignalDeckGeneratorService,
} from "../modules/game";
import { AiConfig } from "./config";

const configuredGateway = (model: AiModelConfig) =>
  AiGateway.layer.pipe(
    Layer.provide(
      Layer.mergeAll(
        RoleSuggesterService.layer,
        QuizGeneratorService.layer,
        QuizChatService.layer,
        SignalDeckGeneratorService.layer,
      ).pipe(Layer.provide(makeAiModelLayer(model))),
    ),
    Layer.provide(CoverImageService.layer),
  );

export const AiGatewayLive = Layer.unwrap(
  AiConfig.useSync((config) =>
    Option.match(config.model, {
      onNone: () => AiGateway.unavailable,
      onSome: configuredGateway,
    }),
  ),
);
