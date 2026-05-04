import { Layer } from "effect";
import { makeD1Layer } from "@party-games/db";
import { AuthServiceLive, makeAuthAdapterLive } from "./modules/auth";
import { RoomRepositoryLive, RoomServiceLive } from "./modules/room";
import { UserRepositoryLive, UserServiceLive } from "./modules/user";
import type { Env } from "../worker";

export const buildWorkerLayer = (env: Env) => {
  const dbLayer = makeD1Layer(env.DB);

  const repositories = Layer.mergeAll(
    RoomRepositoryLive,
    UserRepositoryLive,
    makeAuthAdapterLive(env),
  ).pipe(Layer.provide(dbLayer));

  return Layer.mergeAll(AuthServiceLive, RoomServiceLive, UserServiceLive).pipe(
    Layer.provide(repositories),
  );
};
