import { Layer } from "effect"
import { makeD1Layer } from "@party-games/db"
import { AuthAdapterLive, AuthServiceLive } from "./modules/auth"
import { RoomRepositoryLive, RoomServiceLive } from "./modules/room"
import { UserRepositoryLive, UserServiceLive } from "./modules/user"
import type { Env } from "../worker"

export const buildWorkerLayer = (env: Env) => {
  const dbLayer = makeD1Layer(env.DB as any)

  const repositories = Layer.mergeAll(
    RoomRepositoryLive,
    UserRepositoryLive,
    AuthAdapterLive,
  ).pipe(Layer.provide(dbLayer))

  return Layer.mergeAll(
    AuthServiceLive,
    RoomServiceLive,
    UserServiceLive,
  ).pipe(Layer.provide(repositories))
}
