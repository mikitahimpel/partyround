import { Layer } from "effect"
import { makeD1Layer } from "@party-games/db"
import { AuthServiceLive } from "./modules/auth"
import { RoomServiceLive } from "./modules/room"
import { UserServiceLive } from "./modules/user"
import type { Env } from "../worker"

export const buildWorkerLayer = (env: Env) => {
  const dbLayer = makeD1Layer(env.DB as any)

  return Layer.mergeAll(
    AuthServiceLive,
    RoomServiceLive,
    UserServiceLive,
  ).pipe(Layer.provide(dbLayer))
}
