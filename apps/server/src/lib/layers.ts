import { Layer } from "effect"
import { makeD1Layer } from "@party-games/db"
import { AuthServiceLive } from "./modules/auth/auth-service"
import { RoomServiceLive } from "./modules/room/room-service"
import { UserServiceLive } from "./modules/user/user-service"
import type { Env } from "../worker"

export const buildWorkerLayer = (env: Env) => {
  const dbLayer = makeD1Layer(env.DB as any)

  return Layer.mergeAll(
    AuthServiceLive,
    RoomServiceLive,
    UserServiceLive,
  ).pipe(Layer.provide(dbLayer))
}
