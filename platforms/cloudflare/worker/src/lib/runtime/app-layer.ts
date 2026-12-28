import { Layer, Option } from "effect";
import { Database } from "@partyround/server-db";
import { AuthAdapterLive, AuthServiceLive } from "../modules/auth";
import { DisplayRepository, DisplayService, PairingSecrets } from "../modules/display";
import { QuizRepository } from "../modules/game";
import {
  ImageBucket,
  ImageFetcher,
  ImageGenerator,
  ImageRepository,
  ImageStore,
} from "../modules/image";
import {
  GameNightRepository,
  GameNightService,
  PackGenerator,
  PackPictures,
  PackRepository,
  PackService,
  RoomPlanService,
} from "../modules/library";
import { ConnectedAppsService, OAuthGrantRepository } from "../modules/oauth";
import { AiQuota, RoomGateway, RoomRepository, RoomService } from "../modules/room";
import { UserRepository, UserService } from "../modules/user";
import { AiGatewayLive } from "./ai-layer";
import { AiConfig, AuthConfig, ImageConfig } from "./config";
import { PublicUrls } from "./public-urls";
import { WorkerEnv } from "./worker-env";

const DatabaseLive = Layer.unwrap(WorkerEnv.useSync((env) => Database.fromD1(env.DB)));

const RepositoriesLive = Layer.mergeAll(
  RoomRepository.layer,
  UserRepository.layer,
  QuizRepository.layer,
  DisplayRepository.layer,
  PackRepository.layer,
  GameNightRepository.layer,
  OAuthGrantRepository.layer,
  ImageRepository.layer,
  AuthAdapterLive,
).pipe(Layer.provide(DatabaseLive));

const ImageBucketLive = Layer.unwrap(WorkerEnv.useSync((env) => ImageBucket.fromR2(env.IMAGES)));

const ImageGeneratorLive = Layer.unwrap(
  ImageConfig.useSync((config) =>
    Option.match(config.model, {
      onNone: () => ImageGenerator.placeholder,
      onSome: ImageGenerator.gemini,
    }),
  ),
).pipe(Layer.provide(ImageConfig.layer));

const ImagesLive = ImageStore.layer.pipe(
  Layer.provide(Layer.mergeAll(ImageBucketLive, ImageGeneratorLive, ImageFetcher.layer)),
);

const LibraryServicesLive = GameNightService.layer.pipe(Layer.provideMerge(PackService.layer));

export const CoreServicesLive = Layer.mergeAll(
  AuthServiceLive,
  RoomService.layer,
  UserService.layer,
  DisplayService.layer,
  LibraryServicesLive,
  ConnectedAppsService.layer,
).pipe(
  Layer.provideMerge(ImagesLive),
  Layer.provideMerge(RepositoriesLive),
  Layer.provideMerge(PairingSecrets.layer),
  Layer.provideMerge(PublicUrls.layer),
  Layer.provideMerge(AuthConfig.layer),
);

const PlanningLive = Layer.mergeAll(RoomPlanService.layer, PackGenerator.layer, PackPictures.layer);

export const AppServicesLive = PlanningLive.pipe(
  Layer.provideMerge(Layer.mergeAll(RoomGateway.layer, AiQuota.layer, AiGatewayLive)),
  Layer.provideMerge(CoreServicesLive),
  Layer.provideMerge(AiConfig.layer),
);
