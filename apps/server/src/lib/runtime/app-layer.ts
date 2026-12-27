import { Layer } from "effect";
import { Database } from "@partyround/db";
import { AuthAdapterLive, AuthServiceLive } from "../modules/auth";
import { DisplayRepository, DisplayService, PairingSecrets } from "../modules/display";
import { QuizRepository } from "../modules/game";
import {
  GameNightRepository,
  GameNightService,
  PackGenerator,
  PackRepository,
  PackService,
  RoomPlanService,
} from "../modules/library";
import { ConnectedAppsService, OAuthGrantRepository } from "../modules/oauth";
import { AiQuota, RoomGateway, RoomRepository, RoomService } from "../modules/room";
import { UserRepository, UserService } from "../modules/user";
import { AiGatewayLive } from "./ai-layer";
import { AiConfig, AuthConfig } from "./config";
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
  AuthAdapterLive,
).pipe(Layer.provide(DatabaseLive));

const LibraryServicesLive = GameNightService.layer.pipe(Layer.provideMerge(PackService.layer));

export const CoreServicesLive = Layer.mergeAll(
  AuthServiceLive,
  RoomService.layer,
  UserService.layer,
  DisplayService.layer,
  LibraryServicesLive,
  ConnectedAppsService.layer,
).pipe(
  Layer.provideMerge(RepositoriesLive),
  Layer.provideMerge(PairingSecrets.layer),
  Layer.provideMerge(PublicUrls.layer),
  Layer.provideMerge(AuthConfig.layer),
);

const PlanningLive = Layer.mergeAll(RoomPlanService.layer, PackGenerator.layer);

export const AppServicesLive = PlanningLive.pipe(
  Layer.provideMerge(Layer.mergeAll(RoomGateway.layer, AiQuota.layer, AiGatewayLive)),
  Layer.provideMerge(CoreServicesLive),
  Layer.provideMerge(AiConfig.layer),
);
