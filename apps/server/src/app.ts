import { Hono } from "hono";
import { Layer } from "effect";
import type { Env } from "./worker";
import { authRoutes } from "./lib/modules/auth";
import { roomRoutes } from "./lib/modules/room";
import { userRoutes } from "./lib/modules/user";
import { buildWorkerLayer } from "./lib/layers";

export type HonoEnv = { Bindings: Env; Variables: { layer: Layer.Layer<any, any, any> } };

export const app = new Hono<HonoEnv>();

app.use("/*", async (c, next) => {
  c.set("layer", buildWorkerLayer(c.env));
  await next();
});

app.route("/auth", authRoutes);
app.route("/rooms", roomRoutes);
app.route("/users", userRoutes);

app.get("/ws/room/:roomCode", async (c) => {
  const roomCode = c.req.param("roomCode");
  const id = c.env.ROOM_DO.idFromName(roomCode);
  const stub = c.env.ROOM_DO.get(id);
  return stub.fetch(c.req.raw);
});
