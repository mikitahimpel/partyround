import { Hono } from "hono"
import { Effect, Schema } from "effect"
import type { Env } from "../worker.js"
import { RoomService } from "../services/room-service.js"
import { AuthService } from "../services/auth-service.js"
import { CreateRoom } from "@party-games/schema/api/room"
import { runWithLayer } from "../lib/run-effect.js"

type HonoEnv = { Bindings: Env; Variables: { layer: any } }

export const roomRoutes = new Hono<HonoEnv>()

const getAuthUser = Effect.gen(function* () {
  // NOTE: token is passed in via a ref or we restructure to pass it.
  // For now we'll extract inline in each handler.
  yield* Effect.void
}) // placeholder — see actual usage below

// Create room
roomRoutes.post("/", async (c) => {
  const body = await c.req.json()
  const token = c.req.header("Authorization")?.replace("Bearer ", "")

  const result = await runWithLayer(
    Effect.gen(function* () {
      const input = yield* Schema.decode(CreateRoom.request)(body)

      const auth = yield* AuthService
      if (!token) return yield* Effect.fail(new Error("Unauthorized"))
      const session = yield* auth.getSession(token)
      if (!session) return yield* Effect.fail(new Error("Unauthorized"))

      const rooms = yield* RoomService
      return yield* rooms.create({
        name: input.name,
        mode: input.mode,
        settings: input.settings,
        createdBy: session.user.id,
      })
    }),
    c.get("layer"),
  )

  return c.json(result, 201)
})

// Get room by code
roomRoutes.get("/:code", async (c) => {
  const code = c.req.param("code")

  const result = await runWithLayer(
    Effect.gen(function* () {
      const rooms = yield* RoomService
      return yield* rooms.getByCode(code)
    }),
    c.get("layer"),
  )

  return c.json(result)
})

// List user's rooms
roomRoutes.get("/", async (c) => {
  const token = c.req.header("Authorization")?.replace("Bearer ", "")

  const result = await runWithLayer(
    Effect.gen(function* () {
      const auth = yield* AuthService
      if (!token) return yield* Effect.fail(new Error("Unauthorized"))
      const session = yield* auth.getSession(token)
      if (!session) return yield* Effect.fail(new Error("Unauthorized"))

      const rooms = yield* RoomService
      return yield* rooms.listByUser(session.user.id)
    }),
    c.get("layer"),
  )

  return c.json(result)
})
