import { Layer } from "effect";
import { Database } from "@partyround/db";
import { makeAuthServiceLive, makeAuthAdapterLive } from "./modules/auth";
import { QuizRepositoryLive } from "./modules/game/quiz-repository";
import { RoomRepositoryLive, RoomServiceLive } from "./modules/room";
import { UserRepositoryLive, UserServiceLive } from "./modules/user";
import type { Env } from "../env";

export const buildWorkerLayer = (env: Env) => {
  const dbLayer = Database.fromD1(env.DB);

  const repositories = Layer.mergeAll(
    RoomRepositoryLive,
    UserRepositoryLive,
    QuizRepositoryLive,
    makeAuthAdapterLive(env),
  ).pipe(Layer.provide(dbLayer));

  const services = Layer.mergeAll(
    makeAuthServiceLive(env.BETTER_AUTH_SECRET),
    RoomServiceLive,
    UserServiceLive,
  ).pipe(Layer.provide(repositories));

  return Layer.mergeAll(services, repositories);
};
