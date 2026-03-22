import { Layer } from "effect"
import { makeD1Layer } from "@party-games/db"
import { AuthServiceLive } from "./services/auth-service.js"
import { RoomServiceLive } from "./services/room-service.js"
import { UserServiceLive } from "./services/user-service.js"
import type { Env } from "./worker.js"

/**
 * Build the full Worker-level layer from Cloudflare bindings.
 * This provides: SqliteDrizzle, AuthService, RoomService, UserService
 */
export const buildWorkerLayer = (env: Env) => {
  const dbLayer = makeD1Layer(env.DB as any)

  return Layer.mergeAll(
    AuthServiceLive,
    RoomServiceLive,
    UserServiceLive,
  ).pipe(Layer.provide(dbLayer))
}
