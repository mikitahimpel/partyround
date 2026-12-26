import { Layer } from "effect";
import { Database } from "@partyround/db";
import { AuthAdapterLive, AuthServiceLive } from "../modules/auth";
import { DisplayRepository, DisplayService, PairingSecrets } from "../modules/display";
import { QuizRepository } from "../modules/game";
import { AiQuota, RoomGateway, RoomRepository, RoomService } from "../modules/room";
import { UserRepository, UserService } from "../modules/user";
import { AiGatewayLive } from "./ai-layer";
import { AiConfig, AuthConfig } from "./config";
import { WorkerEnv } from "./worker-env";

const DatabaseLive = Layer.unwrap(WorkerEnv.useSync((env) => Database.fromD1(env.DB)));

const RepositoriesLive = Layer.mergeAll(
  RoomRepository.layer,
  UserRepository.layer,
  QuizRepository.layer,
  DisplayRepository.layer,
  AuthAdapterLive,
).pipe(Layer.provide(DatabaseLive));

export const CoreServicesLive = Layer.mergeAll(
  AuthServiceLive,
  RoomService.layer,
  UserService.layer,
  DisplayService.layer,
).pipe(
  Layer.provideMerge(RepositoriesLive),
  Layer.provideMerge(PairingSecrets.layer),
  Layer.provideMerge(AuthConfig.layer),
);

export const AppServicesLive = Layer.mergeAll(RoomGateway.layer, AiQuota.layer, AiGatewayLive).pipe(
  Layer.provideMerge(CoreServicesLive),
  Layer.provideMerge(AiConfig.layer),
);
