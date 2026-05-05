import { Hono } from "hono";
import { Layer } from "effect";
import type { Env } from "./worker";
import { authRoutes } from "./lib/modules/auth";
import { roomRoutes } from "./lib/modules/room";
import { userRoutes } from "./lib/modules/user";
import { buildWorkerLayer } from "./lib/layers";
import {
  handleLocalRoomAction,
  handleLocalRoomSocket,
  handleLocalRoomState,
  isLocalRoomRuntimeEnabled,
} from "./lib/modules/game/local-room-runtime";

export type HonoEnv = { Bindings: Env; Variables: { layer: Layer.Layer<any, any, any> } };

const proxyRoomRequest = (c: {
  env: Env;
  req: { param: (name: string) => string; raw: Request };
}) => {
  const roomCode = c.req.param("roomCode");
  const id = c.env.ROOM_DO.idFromName(roomCode);
  const stub = c.env.ROOM_DO.get(id);
  const request = c.req.raw;
  const init: RequestInit = {
    method: request.method,
    headers: request.headers,
  };

  if (request.method !== "GET" && request.method !== "HEAD") {
    init.body = request.body;
  }

  return stub.fetch(request.url, init);
};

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
  .get("/ws/room/:roomCode/state", (c) =>
    isLocalRoomRuntimeEnabled() ? handleLocalRoomState(c) : proxyRoomRequest(c),
  )
  .post("/ws/room/:roomCode/action", (c) =>
    isLocalRoomRuntimeEnabled()
      ? handleLocalRoomAction(c)
      : new Response("Not Found", { status: 404 }),
  )
  .get("/ws/room/:roomCode", (c) =>
    isLocalRoomRuntimeEnabled() ? handleLocalRoomSocket(c) : proxyRoomRequest(c),
  );

export const app = base;
export type AppType = typeof base;
