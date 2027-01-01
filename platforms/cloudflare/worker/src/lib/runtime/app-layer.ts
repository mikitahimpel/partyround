import { Layer, Option } from "effect";
import { QuizRepository } from "@partyround/server-ai";
import {
  AccountService,
  ConnectedAppsService,
  OAuthGrantRepository,
  UserRepository,
  UserService,
} from "@partyround/server-auth";
import {
  DisplayRepository,
  DisplayService,
  OpenRoomRepository,
  PairingSecrets,
} from "@partyround/server-display";
import { LinkedHostsLive } from "../platform/linked-hosts";
import {
  imageGeneratorUnavailable,
  ImageRepository,
  ImageStoreLive,
} from "@partyround/server-images";
import {
  GameNightRepository,
  GameNightServiceLive,
  PackGenerator,
  PackPicturesLive,
  PackRepository,
  PackServiceLive,
  RoomPlanServiceLive,
} from "@partyround/server-library";
import {
  RoomRepository,
  RoomServiceLive,
  SessionRepository,
  SessionServiceLive,
} from "@partyround/server-room";
import { AccountStoreLive } from "../platform/auth/account-store-live";
import { AuthAdapterLive } from "../platform/auth/auth-adapter";
import { MailerLive } from "../platform/email/mailer";
import { AuthServiceLive } from "../platform/auth/auth-service-live";
import { databaseFromD1 } from "../platform/database";
import { imageBucketFromR2, imageFetcherLive, imageGeneratorGeminiLive } from "../platform/images";
import { AiQuotaLive } from "../platform/room/ai-quota";
import { RoomGatewayLive } from "../platform/room/room-gateway";
import { AiGatewayFromConfig } from "./ai-layer";
import { AiConfig, AuthConfig, ImageConfig } from "./config";
import { PublicUrls } from "./public-urls";
import { WorkerEnv } from "./worker-env";

const DatabaseLive = Layer.unwrap(WorkerEnv.useSync((env) => databaseFromD1(env.DB)));

const RepositoriesLive = Layer.mergeAll(
  RoomRepository.layer,
  SessionRepository.layer,
  UserRepository.layer,
  QuizRepository.layer,
  DisplayRepository.layer,
  OpenRoomRepository.layer,
  PackRepository.layer,
  GameNightRepository.layer,
  OAuthGrantRepository.layer,
  ImageRepository.layer,
  AuthAdapterLive,
).pipe(Layer.provide(Layer.mergeAll(DatabaseLive, MailerLive)));

const AccountServiceLive = AccountService.layer.pipe(Layer.provide(AccountStoreLive));

const ImageBucketLive = Layer.unwrap(WorkerEnv.useSync((env) => imageBucketFromR2(env.IMAGES)));

const ImageGeneratorLive = Layer.unwrap(
  ImageConfig.useSync((config) =>
    Option.match(config.model, {
      onNone: () => imageGeneratorUnavailable,
      onSome: imageGeneratorGeminiLive,
    }),
  ),
).pipe(Layer.provide(ImageConfig.layer));

const ImagesLive = ImageStoreLive.pipe(
  Layer.provide(Layer.mergeAll(ImageBucketLive, ImageGeneratorLive, imageFetcherLive)),
);

// A room and the games it plays: the room service keeps the room's sessions in step with it.
const RoomServicesLive = RoomServiceLive.pipe(Layer.provideMerge(SessionServiceLive));

const LibraryServicesLive = GameNightServiceLive.pipe(Layer.provideMerge(PackServiceLive));

// A linked TV asks for its host's name and rooms, which the room and user services know.
const DisplayServiceLive = DisplayService.layer.pipe(
  Layer.provide(LinkedHostsLive),
  Layer.provide(Layer.mergeAll(RoomServicesLive, UserService.layer)),
);

export const CoreServicesLive = Layer.mergeAll(
  AuthServiceLive,
  RoomServicesLive,
  UserService.layer,
  DisplayServiceLive,
  LibraryServicesLive,
  ConnectedAppsService.layer,
  AccountServiceLive,
).pipe(
  Layer.provideMerge(ImagesLive),
  Layer.provideMerge(RepositoriesLive),
  Layer.provideMerge(PairingSecrets.layer),
  Layer.provideMerge(PublicUrls.layer),
  Layer.provideMerge(AuthConfig.layer),
);

const PlanningLive = Layer.mergeAll(RoomPlanServiceLive, PackGenerator.layer, PackPicturesLive);

export const AppServicesLive = PlanningLive.pipe(
  Layer.provideMerge(Layer.mergeAll(RoomGatewayLive, AiQuotaLive, AiGatewayFromConfig)),
  Layer.provideMerge(CoreServicesLive),
  Layer.provideMerge(AiConfig.layer),
);

/** What the room's AI judge needs: the model, when one is configured, and the AI quota. */
export const JudgeServicesLive = Layer.mergeAll(AiGatewayFromConfig, AiQuotaLive).pipe(
  Layer.provideMerge(CoreServicesLive),
  Layer.provideMerge(AiConfig.layer),
);
