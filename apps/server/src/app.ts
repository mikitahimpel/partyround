import { Hono } from "hono"
import { cors } from "hono/cors"
import { Layer } from "effect"
import type { Env } from "./worker"
import { authRoutes } from "./lib/modules/auth/auth-routes"
import { roomRoutes } from "./lib/modules/room/room-routes"
import { userRoutes } from "./lib/modules/user/user-routes"
import { buildWorkerLayer } from "./lib/layers"

type HonoEnv = { Bindings: Env; Variables: { layer: Layer.Layer<any, any, any> } }

export const app = new Hono<HonoEnv>()

app.use("/api/*", cors())

app.use("/api/*", async (c, next) => {
  c.set("layer", buildWorkerLayer(c.env))
  await next()
})

app.route("/api/auth", authRoutes)
app.route("/api/rooms", roomRoutes)
app.route("/api/users", userRoutes)

app.get("/ws/room/:roomCode", async (c) => {
  const roomCode = c.req.param("roomCode")
  const id = c.env.ROOM_DO.idFromName(roomCode)
  const stub = c.env.ROOM_DO.get(id)
  return stub.fetch(c.req.raw)
})

app.all("*", (c) => c.text("Not Found", 404))
