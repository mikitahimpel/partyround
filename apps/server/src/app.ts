import { Hono } from "hono";
import { Layer } from "effect";
import type { Env } from "./worker";
import { authRoutes } from "./lib/modules/auth";
import { roomRoutes } from "./lib/modules/room";
import { userRoutes } from "./lib/modules/user";
import { buildWorkerLayer } from "./lib/layers";

export type HonoEnv = { Bindings: Env; Variables: { layer: Layer.Layer<any, any, any> } };

const base = new Hono<HonoEnv>()
  .use("/*", async (c, next) => {
    if (!c.env?.DB) {
      return c.json(
        { error: "Cloudflare bindings not available. Ensure platform.env is configured." },
        503,
      );
    }
    c.set("layer", buildWorkerLayer(c.env));
    await next();
  })
  .route("/auth", authRoutes)
  .route("/rooms", roomRoutes)
  .route("/users", userRoutes)
  .get("/ws/room/:roomCode/state", async (c) => {
    const roomCode = c.req.param("roomCode");
    const id = c.env.ROOM_DO.idFromName(roomCode);
    const stub = c.env.ROOM_DO.get(id);
    return stub.fetch(c.req.raw);
  })
  .get("/ws/room/:roomCode", async (c) => {
    const roomCode = c.req.param("roomCode");
    const id = c.env.ROOM_DO.idFromName(roomCode);
    const stub = c.env.ROOM_DO.get(id);
    return stub.fetch(c.req.raw);
  });

export const app = base;
export type AppType = typeof base;
