import { Hono } from "hono"
import { cors } from "hono/cors"
import { Layer } from "effect"
import type { Env } from "./worker.js"
import { authRoutes } from "./routes/auth.js"
import { roomRoutes } from "./routes/room.js"
import { userRoutes } from "./routes/user.js"
import { buildWorkerLayer } from "./layers.js"

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type HonoEnv = { Bindings: Env; Variables: { layer: Layer.Layer<any, any, any> } }

export const app = new Hono<HonoEnv>()

// CORS
app.use("/api/*", cors())

// Layer middleware — stores the composed layer for route handlers to use
app.use("/api/*", async (c, next) => {
  c.set("layer", buildWorkerLayer(c.env))
  await next()
})

// API routes
app.route("/api/auth", authRoutes)
app.route("/api/rooms", roomRoutes)
app.route("/api/users", userRoutes)

// WebSocket upgrade → route to Durable Object
app.get("/ws/room/:roomCode", async (c) => {
  const roomCode = c.req.param("roomCode")
  const id = c.env.ROOM_DO.idFromName(roomCode)
  const stub = c.env.ROOM_DO.get(id)
  return stub.fetch(c.req.raw)
})

// Fallback: SvelteKit handler (TODO: mount after adapter setup)
app.all("*", (c) => {
  return c.text("Not Found", 404)
})
