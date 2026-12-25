import { Layer } from "effect";
import { Database } from "@partyround/db";
import { makeAuthServiceLive, makeAuthAdapterLive } from "./modules/auth";
import { QuizRepository } from "./modules/game/quiz-repository";
import { RoomRepository, RoomService } from "./modules/room";
import { UserRepository, UserService } from "./modules/user";
import type { Env } from "../env";

export const buildWorkerLayer = (env: Env) => {
  const dbLayer = Database.fromD1(env.DB);

  const repositories = Layer.mergeAll(
    RoomRepository.layer,
    UserRepository.layer,
    QuizRepository.layer,
    makeAuthAdapterLive(env),
  ).pipe(Layer.provide(dbLayer));

  const services = Layer.mergeAll(
    makeAuthServiceLive(env.BETTER_AUTH_SECRET),
    RoomService.layer,
    UserService.layer,
  ).pipe(Layer.provide(repositories));

  return Layer.mergeAll(services, repositories);
};
