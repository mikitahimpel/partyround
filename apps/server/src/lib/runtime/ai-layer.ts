import { Layer, Option } from "effect";
import {
  AiGateway,
  type AiModelConfig,
  makeAiModelLayer,
  makeCoverImageLayer,
  QuizChatService,
  QuizGeneratorService,
  RoleSuggesterService,
  SignalDeckGeneratorService,
} from "../modules/game";
import { AiConfig } from "./config";
import { WorkerEnv } from "./worker-env";

const coverImagesLive = Layer.unwrap(WorkerEnv.useSync((env) => makeCoverImageLayer(env.IMAGES)));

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
    Layer.provide(coverImagesLive),
  );

export const AiGatewayLive = Layer.unwrap(
  AiConfig.useSync((config) =>
    Option.match(config.model, {
      onNone: () => AiGateway.unavailable,
      onSome: configuredGateway,
    }),
  ),
);
