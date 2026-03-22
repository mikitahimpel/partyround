import { Layer } from "effect"
import { makeD1Layer } from "@party-games/db"
import { AuthServiceLive } from "./modules/auth/auth-service.js"
import { RoomServiceLive } from "./modules/room/room-service.js"
import { UserServiceLive } from "./modules/user/user-service.js"
import type { Env } from "../worker.js"

export const buildWorkerLayer = (env: Env) => {
  const dbLayer = makeD1Layer(env.DB as any)

  return Layer.mergeAll(
    AuthServiceLive,
    RoomServiceLive,
    UserServiceLive,
  ).pipe(Layer.provide(dbLayer))
}
